// B7a DB 시험이 12-02부터 CI에서 계속 깨진 원인의 DB 없는 재현.
// 시험이 시계를 '과거 고정 날짜'로 돌려 flush하면 lastFlushAt이 과거로 남고, 시계를 되돌린 뒤의 add()는 주기(15초)가 지났다고 보고
// 배경 flush를 시작한다 → 뒤 시험의 실패 주입·failures 횟수에 끼어든다. (11-26 0시가 실제로 지나기 전에는 고정 날짜가 '미래'라 가려졌다.)
import { describe, expect, it, vi } from 'vitest';
import { Clock } from '../src/common/clock';
import { LinkCounter } from '../src/pages/link-counter';
import type { PrismaService } from '../src/prisma/prisma.service';

function setup() {
  const exec = vi.fn(async () => 1);
  const prisma = { $executeRaw: exec } as unknown as PrismaService;
  const clock = new Clock();
  const counter = new LinkCounter(prisma, clock);
  return { exec, clock, counter };
}

describe('LinkCounter — 시계를 과거로 돌려 flush한 뒤', () => {
  it('되돌린 직후 add()는 주기가 지난 것으로 보고 배경 flush를 시작한다(재현)', async () => {
    const { exec, clock, counter } = setup();
    const real = clock.now;
    try {
      clock.now = () => Date.now() - 20 * 86_400_000; // 지금보다 20일 전 고정 날짜를 흉내
      counter.add('AAAAAAAA', 'view');
      await counter.flush();
      expect(exec).toHaveBeenCalledTimes(1);
    } finally {
      clock.now = real;
    }
    counter.add('AAAAAAAA', 'view'); // 시계가 20일 앞으로 돌아옴 → 즉시 배경 flush
    expect(exec).toHaveBeenCalledTimes(2);
    await counter.flush();
    counter.onModuleDestroy();
  });

  it('실제 시각으로 flush를 한 번 해 두면 add()가 배경 flush를 시작하지 않는다(시험 쪽 고침의 근거)', async () => {
    const { exec, clock, counter } = setup();
    const real = clock.now;
    try {
      clock.now = () => Date.now() - 20 * 86_400_000;
      counter.add('AAAAAAAA', 'view');
      await counter.flush();
    } finally {
      clock.now = real;
    }
    await counter.flush(); // 실제 시각으로 lastFlushAt 재정렬(대기 칸 없으면 바로 돌아오지만 lastFlushAt은 갱신)
    exec.mockClear();
    counter.add('AAAAAAAA', 'view');
    expect(exec).not.toHaveBeenCalled();
    counter.onModuleDestroy();
  });
});
