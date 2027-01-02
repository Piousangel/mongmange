// 순수 Node 메모리 전용 X.509v3 자체서명 RSA 인증서 생성기 (테스트 전용, 디스크 잔존 키 0건)
// - expo-updates CertificateChain(keyUsage=digitalSignature, EKU=1.3.6.1.5.5.7.3.3) 및 Node crypto.X509Certificate 호환
import { createSign, generateKeyPairSync } from 'node:crypto';

function derLen(n: number): Buffer {
  if (n < 0x80) return Buffer.from([n]);
  const bytes: number[] = [];
  let v = n;
  while (v > 0) {
    bytes.unshift(v & 0xff);
    v >>= 8;
  }
  return Buffer.from([0x80 | bytes.length, ...bytes]);
}

function derTag(tag: number, content: Buffer): Buffer {
  return Buffer.concat([Buffer.from([tag]), derLen(content.length), content]);
}

function derSeq(...items: Buffer[]): Buffer {
  return derTag(0x30, Buffer.concat(items));
}

function derSet(...items: Buffer[]): Buffer {
  return derTag(0x31, Buffer.concat(items));
}

function derInt(value: number | Buffer): Buffer {
  let buf = typeof value === 'number' ? Buffer.from([value]) : value;
  while (buf.length > 1 && buf[0] === 0 && (buf[1] & 0x80) === 0) buf = buf.subarray(1);
  if (buf[0] & 0x80) buf = Buffer.concat([Buffer.from([0x00]), buf]);
  return derTag(0x02, buf);
}

function derOid(oid: string): Buffer {
  const parts = oid.split('.').map(Number);
  const out = [parts[0] * 40 + parts[1]];
  for (let i = 2; i < parts.length; i++) {
    const sub: number[] = [];
    let v = parts[i];
    sub.unshift(v & 0x7f);
    v >>= 7;
    while (v > 0) {
      sub.unshift((v & 0x7f) | 0x80);
      v >>= 7;
    }
    out.push(...sub);
  }
  return derTag(0x06, Buffer.from(out));
}

function derBitString(content: Buffer, unusedBits = 0): Buffer {
  return derTag(0x03, Buffer.concat([Buffer.from([unusedBits]), content]));
}

function derOctetString(content: Buffer): Buffer {
  return derTag(0x04, content);
}

function derUtcTime(date: Date): Buffer {
  const pad = (n: number) => String(n).padStart(2, '0');
  const yy = String(date.getUTCFullYear() % 100).padStart(2, '0');
  const s = `${yy}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
  return derTag(0x17, Buffer.from(s, 'ascii'));
}

function derName(cn: string): Buffer {
  // commonName OID 2.5.4.3
  return derSeq(derSet(derSeq(derOid('2.5.4.3'), derTag(0x0c, Buffer.from(cn, 'utf8')))));
}

export interface EphemeralCertOptions {
  commonName?: string;
  notBefore?: Date;
  notAfter?: Date;
  includeCodeSigningEku?: boolean;
}

/** 런타임 메모리에서만 RSA-2048 키쌍 + X.509v3 PEM 인증서를 생성한다 (디스크 I/O 0건) */
export function generateEphemeralCodeSigningCert(opts: EphemeralCertOptions = {}): {
  privateKey: string;
  publicKey: string;
  certificatePem: string;
} {
  const {
    commonName = 'mongmangE OTA test',
    notBefore = new Date(Date.now() - 60_000),
    notAfter = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    includeCodeSigningEku = true,
  } = opts;

  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'der' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

  // sha256WithRSAEncryption: 1.2.840.113549.1.1.11
  const sha256RsaAlgId = derSeq(derOid('1.2.840.113549.1.1.11'), Buffer.from([0x05, 0x00]));
  const name = derName(commonName);
  const validity = derSeq(derUtcTime(notBefore), derUtcTime(notAfter));

  const extensions: Buffer[] = [
    // Key Usage (2.5.29.15), critical=true, digitalSignature (bit 0 = 0x80, 7 unused bits)
    derSeq(derOid('2.5.29.15'), Buffer.from([0x01, 0x01, 0xff]), derOctetString(derBitString(Buffer.from([0x80]), 7))),
  ];
  if (includeCodeSigningEku) {
    // Extended Key Usage (2.5.29.37), critical=true, id-kp-codeSigning (1.3.6.1.5.5.7.3.3)
    extensions.push(
      derSeq(derOid('2.5.29.37'), Buffer.from([0x01, 0x01, 0xff]), derOctetString(derSeq(derOid('1.3.6.1.5.5.7.3.3')))),
    );
  } else {
    // serverAuth only (1.3.6.1.5.5.7.3.1) — NOT code signing
    extensions.push(
      derSeq(derOid('2.5.29.37'), derOctetString(derSeq(derOid('1.3.6.1.5.5.7.3.1')))),
    );
  }

  const tbs = derSeq(
    derTag(0xa0, derInt(2)), // version v3 (2)
    derInt(Buffer.from([0x01, 0x23, 0x45, 0x67])), // serialNumber
    sha256RsaAlgId,
    name,
    validity,
    name,
    publicKey, // already DER-encoded SubjectPublicKeyInfo
    derTag(0xa3, derSeq(...extensions)),
  );

  const signature = createSign('RSA-SHA256').update(tbs).sign(privateKey);
  const certDer = derSeq(tbs, sha256RsaAlgId, derBitString(signature, 0));
  const b64 = certDer.toString('base64').replace(/(.{64})/g, '$1\n').trimEnd();
  const certificatePem = `-----BEGIN CERTIFICATE-----\n${b64}\n-----END CERTIFICATE-----\n`;

  const spkiB64 = publicKey.toString('base64').replace(/(.{64})/g, '$1\n').trimEnd();
  const publicKeyPem = `-----BEGIN PUBLIC KEY-----\n${spkiB64}\n-----END PUBLIC KEY-----\n`;

  return { privateKey, publicKey: publicKeyPem, certificatePem };
}
