// 몽망이 홈·잠금화면 한지 위젯(iOS 16.4+).
// 계약: App Group·키는 apps/mobile/src/widget/contract.ts와 같은 문자열(test/c10-native.test.ts가 고정).
// 정책: 스스로 새로 고치지 않고(.never) 앱이 값을 쓸 때만 WidgetBridge가 다시 그린다.
// R11 zero-trace · K3 안전 가드: 수면 시각·수면 길이·스트릭 숫자·건강 지표·원문 없이 이름과 잔잔한 한지 상태만 표시한다.
import SwiftUI
import WidgetKit

private let appGroup = "group.com.piousangel.mongmange"
private let valueKey = "mong.widget.v1"

private struct MongWidgetPayload: Decodable {
  let v: Int?
  let name: String?
  let state: String?
  let timeOfDay: String?
  let season: String?
  let lunar: String?
  let tone: String?
  let bgHex: String?
  let inkHex: String?
  let note: String?
  let quiet: Bool?
  let locale: String?
  let solarTermName: String?
  let solarTermLine: String?
  let inkMoodHex: String?
  let hasFreshMorningPostcard: Bool?
}

struct MongEntry: TimelineEntry {
  let date: Date
  let name: String
  let state: String
  let tone: String
  let lunar: String
  let bgHex: String
  let inkHex: String
  let note: String
  let quiet: Bool
  let locale: String
  let solarTermName: String
  let solarTermLine: String
  let inkMoodHex: String
  let hasFreshMorningPostcard: Bool

  private static func defaultDisplayName(locale: String) -> String {
    locale == "en" ? "Mongmangi" : "몽망이"
  }

  private static func sanitizedHex(_ raw: String?, fallback: String) -> String {
    guard let raw = raw?.trimmingCharacters(in: .whitespacesAndNewlines),
          raw.hasPrefix("#"),
          raw.count == 7 else {
      return fallback
    }
    let hexDigits = raw.dropFirst()
    guard UInt64(hexDigits, radix: 16) != nil else {
      return fallback
    }
    return "#\(hexDigits.uppercased())"
  }

  static let neutral = MongEntry(
    date: Date(),
    name: "몽망이",
    state: "awake",
    tone: "hanji",
    lunar: "full",
    bgHex: "#EFE8DA",
    inkHex: "#2B2A28",
    note: "",
    quiet: false,
    locale: "ko",
    solarTermName: "",
    solarTermLine: "",
    inkMoodHex: "#4E6E64",
    hasFreshMorningPostcard: false
  )

  static func decode(raw: String?, date: Date = Date()) -> MongEntry {
    guard let trimmed = raw?.trimmingCharacters(in: .whitespacesAndNewlines), !trimmed.isEmpty else {
      return MongEntry(
        date: date,
        name: defaultDisplayName(locale: "ko"),
        state: "awake",
        tone: "hanji",
        lunar: "full",
        bgHex: "#EFE8DA",
        inkHex: "#2B2A28",
        note: "",
        quiet: false,
        locale: "ko",
        solarTermName: "",
        solarTermLine: "",
        inkMoodHex: "#4E6E64",
        hasFreshMorningPostcard: false
      )
    }
    // 1.0 평문 이름 하위 호환
    if !trimmed.hasPrefix("{") {
      return MongEntry(
        date: date,
        name: String(trimmed.prefix(12)),
        state: "awake",
        tone: "hanji",
        lunar: "full",
        bgHex: "#EFE8DA",
        inkHex: "#2B2A28",
        note: "",
        quiet: false,
        locale: "ko",
        solarTermName: "",
        solarTermLine: "",
        inkMoodHex: "#4E6E64",
        hasFreshMorningPostcard: false
      )
    }
    guard let data = trimmed.data(using: .utf8),
          let decoded = try? JSONDecoder().decode(MongWidgetPayload.self, from: data) else {
      return MongEntry(
        date: date,
        name: defaultDisplayName(locale: "ko"),
        state: "awake",
        tone: "hanji",
        lunar: "full",
        bgHex: "#EFE8DA",
        inkHex: "#2B2A28",
        note: "",
        quiet: false,
        locale: "ko",
        solarTermName: "",
        solarTermLine: "",
        inkMoodHex: "#4E6E64",
        hasFreshMorningPostcard: false
      )
    }
    let quiet = decoded.quiet ?? false
    let mood = ["awake", "sleepy", "asleep"].contains(decoded.state ?? "") ? (decoded.state ?? "awake") : "awake"
    let rawTone = ["hanji", "dusk", "ink"].contains(decoded.tone ?? "") ? (decoded.tone ?? "hanji") : (mood == "asleep" ? "ink" : "hanji")
    // L1: quiet(위기·애도) 모드에서는 tone도 중립 한지/밤먹으로 정규화
    let tone = quiet ? (mood == "asleep" ? "ink" : "hanji") : rawTone
    let lunar = ["new", "waxing", "full", "waning"].contains(decoded.lunar ?? "") ? (decoded.lunar ?? "full") : "full"
    let locale = decoded.locale == "en" ? "en" : "ko"
    let rawName = String((decoded.name ?? "").trimmingCharacters(in: .whitespacesAndNewlines).prefix(12))
    let safeName = rawName.isEmpty ? defaultDisplayName(locale: locale) : rawName
    let safeNote = quiet ? "" : String((decoded.note ?? "").trimmingCharacters(in: .whitespacesAndNewlines).prefix(32))
    let fallbackBg = tone == "ink" ? "#181C28" : (tone == "dusk" ? "#E8DFCE" : "#EFE8DA")
    let fallbackInk = tone == "ink" ? "#E9E2D2" : "#2B2A28"
    let bgHex = quiet ? fallbackBg : sanitizedHex(decoded.bgHex, fallback: fallbackBg)
    let inkHex = quiet ? fallbackInk : sanitizedHex(decoded.inkHex, fallback: fallbackInk)
    let solarTermName = quiet ? "" : String((decoded.solarTermName ?? "").trimmingCharacters(in: .whitespacesAndNewlines).prefix(12))
    let solarTermLine = quiet ? "" : String((decoded.solarTermLine ?? "").trimmingCharacters(in: .whitespacesAndNewlines).prefix(24))
    let inkMoodHex = quiet ? fallbackInk : sanitizedHex(decoded.inkMoodHex, fallback: "#4E6E64")
    let hasFreshMorningPostcard = quiet ? false : (decoded.hasFreshMorningPostcard ?? false)
    return MongEntry(
      date: date,
      name: safeName,
      state: mood,
      tone: tone,
      lunar: lunar,
      bgHex: bgHex,
      inkHex: inkHex,
      note: safeNote,
      quiet: quiet,
      locale: locale,
      solarTermName: solarTermName,
      solarTermLine: solarTermLine,
      inkMoodHex: inkMoodHex,
      hasFreshMorningPostcard: hasFreshMorningPostcard
    )
  }

  var displayName: String {
    name.isEmpty ? Self.defaultDisplayName(locale: locale) : name
  }

  var isDarkTone: Bool {
    tone == "ink" || state == "asleep"
  }

  var accessibilitySummary: String {
    if quiet { return displayName }
    if locale == "en" {
      let moodText = state == "asleep" ? "resting" : (state == "sleepy" ? "sleepy" : "awake")
      return "\(displayName), \(moodText)"
    }
    let moodText = state == "asleep" ? "쉬는 중" : (state == "sleepy" ? "졸림" : "깨어 있음")
    return "\(displayName), \(moodText)"
  }
}

private extension Color {
  init(hexString: String, fallback: Color) {
    let cleaned = hexString.trimmingCharacters(in: .whitespacesAndNewlines).replacingOccurrences(of: "#", with: "")
    guard cleaned.count == 6, let value = UInt64(cleaned, radix: 16) else {
      self = fallback
      return
    }
    let r = Double((value >> 16) & 0xFF) / 255.0
    let g = Double((value >> 8) & 0xFF) / 255.0
    let b = Double(value & 0xFF) / 255.0
    self = Color(red: r, green: g, blue: b)
  }
}

struct MongProvider: TimelineProvider {
  func placeholder(in context: Context) -> MongEntry {
    MongEntry.neutral
  }

  func getSnapshot(in context: Context, completion: @escaping (MongEntry) -> Void) {
    completion(read())
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<MongEntry>) -> Void) {
    // 앱이 값을 쓰면 WidgetBridge가 다시 그리게 한다 — 스스로 새로 고치지 않는다
    completion(Timeline(entries: [read()], policy: .never))
  }

  private func read() -> MongEntry {
    let raw = UserDefaults(suiteName: appGroup)?.string(forKey: valueKey)
    return MongEntry.decode(raw: raw)
  }
}

/// 미니 수묵 몽망이 실루엣(홈·잠금화면 공용)
private struct MongSumiMotifView: View {
  let state: String
  let isDark: Bool
  let quiet: Bool
  let size: CGFloat
  let accented: Bool

  var body: some View {
    let bodyColor: Color = accented ? .primary : (isDark ? Color(red: 0.19, green: 0.18, blue: 0.17) : Color(red: 0.15, green: 0.145, blue: 0.14))
    let rimColor: Color = accented ? .primary.opacity(0.6) : (isDark ? Color(red: 0.85, green: 0.78, blue: 0.65).opacity(0.7) : .clear)
    let eyeColor: Color = accented ? .black : (isDark ? Color(red: 0.91, green: 0.89, blue: 0.82) : Color(red: 0.94, green: 0.91, blue: 0.85))
    let haloColor: Color = accented ? .primary.opacity(0.16) : (isDark ? Color(red: 0.45, green: 0.49, blue: 0.63).opacity(0.22) : Color(red: 0.55, green: 0.51, blue: 0.45).opacity(0.18))
    let compact = size <= 32

    ZStack {
      // 한지 바닥 먹 고임
      Ellipse()
        .fill(haloColor)
        .frame(width: size * 0.92, height: size * 0.22)
        .offset(y: size * 0.34)

      // 실루엣 + 눈(accented/잠금화면에서는 compositingGroup + destinationOut으로 눈 구멍을 깔끔하게 뚫는다)
      ZStack {
        // 붓 꼬리 실루엣
        Capsule()
          .fill(bodyColor)
          .frame(width: size * 0.16, height: size * 0.42)
          .rotationEffect(.degrees(quiet || state == "asleep" ? 34 : 22))
          .offset(x: size * 0.34, y: size * 0.04)

        // 두 귀
        HStack(spacing: size * 0.18) {
          Capsule()
            .fill(bodyColor)
            .frame(width: size * 0.14, height: size * 0.28)
            .rotationEffect(.degrees(-12))
          Capsule()
            .fill(bodyColor)
            .frame(width: size * 0.14, height: size * 0.28)
            .rotationEffect(.degrees(12))
        }
        .offset(y: -size * 0.28)

        // 둥근 수묵 몸
        RoundedRectangle(cornerRadius: size * 0.36, style: .continuous)
          .fill(bodyColor)
          .overlay(
            RoundedRectangle(cornerRadius: size * 0.36, style: .continuous)
              .stroke(rimColor, lineWidth: compact ? 0.8 : 1.2)
          )
          .frame(width: size * 0.76, height: size * 0.62)
          .offset(y: size * 0.04)

        // 눈: 깨어 있음(점) · 졸림(짧은 선) · 쉬는 중(부드러운 감은 선)
        HStack(spacing: size * 0.16) {
          if state == "asleep" {
            Capsule()
              .fill(eyeColor)
              .frame(width: size * 0.14, height: max(1.3, size * 0.036))
            Capsule()
              .fill(eyeColor)
              .frame(width: size * 0.14, height: max(1.3, size * 0.036))
          } else if state == "sleepy" {
            Capsule()
              .fill(eyeColor)
              .frame(width: size * 0.12, height: max(1.5, size * 0.045))
            Capsule()
              .fill(eyeColor)
              .frame(width: size * 0.12, height: max(1.5, size * 0.045))
          } else {
            Circle()
              .fill(eyeColor)
              .frame(width: max(2.8, size * 0.095), height: max(2.8, size * 0.095))
            Circle()
              .fill(eyeColor)
              .frame(width: max(2.8, size * 0.095), height: max(2.8, size * 0.095))
          }
        }
        .offset(y: size * 0.02)
        .blendMode(accented ? .destinationOut : .normal)
      }
      .compositingGroup()
    }
    .frame(width: size, height: size)
  }
}

struct MongWidgetView: View {
  let entry: MongEntry
  @Environment(\.widgetFamily) private var family
  @Environment(\.colorScheme) private var colorScheme
  @Environment(\.widgetRenderingMode) private var renderingMode

  private var isAccented: Bool {
    renderingMode != .fullColor
  }

  private var effectiveDark: Bool {
    entry.isDarkTone || colorScheme == .dark
  }

  private var backgroundColor: Color {
    if effectiveDark && !entry.isDarkTone {
      return Color(hexString: "#1E212B", fallback: Color("$widgetBackground"))
    }
    return Color(hexString: entry.bgHex, fallback: Color("$widgetBackground"))
  }

  private var primaryTextColor: Color {
    if effectiveDark && !entry.isDarkTone {
      return Color(hexString: "#EAE3D4", fallback: Color("$accent"))
    }
    return Color(hexString: entry.inkHex, fallback: Color("$accent"))
  }

  private var secondaryTextColor: Color {
    effectiveDark ? Color(red: 0.75, green: 0.72, blue: 0.66) : Color(red: 0.42, green: 0.40, blue: 0.36)
  }

  private var showSealDot: Bool {
    !entry.quiet && !isAccented
  }

  var body: some View {
    let view = contentForFamily
      .accessibilityElement(children: .combine)
      .accessibilityLabel(entry.accessibilitySummary)

    if #available(iOSApplicationExtension 17.0, *) {
      view.containerBackground(for: .widget) {
        if family == .systemSmall || family == .systemMedium {
          widgetBackdrop
        } else {
          Color.clear
        }
      }
    } else {
      if family == .systemSmall || family == .systemMedium {
        view.background(widgetBackdrop)
      } else {
        view
      }
    }
  }

  @ViewBuilder
  private var widgetBackdrop: some View {
    ZStack {
      backgroundColor
      RadialGradient(
        colors: [
          effectiveDark ? Color.white.opacity(0.05) : Color.white.opacity(0.28),
          .clear,
        ],
        center: .topLeading,
        startRadius: 6,
        endRadius: 150
      )
    }
  }

  @ViewBuilder
  private var contentForFamily: some View {
    switch family {
    case .accessoryCircular:
      ZStack {
        MongSumiMotifView(state: entry.state, isDark: true, quiet: entry.quiet, size: 28, accented: true)
          .widgetAccentable()
      }
      .frame(maxWidth: .infinity, maxHeight: .infinity)

    case .accessoryRectangular:
      HStack(spacing: 8) {
        MongSumiMotifView(state: entry.state, isDark: true, quiet: entry.quiet, size: 28, accented: true)
          .widgetAccentable()
        VStack(alignment: .leading, spacing: 2) {
          Text(entry.displayName)
            .font(.system(.headline, design: .serif))
            .lineLimit(1)
            .minimumScaleFactor(0.75)
          if !entry.quiet && !entry.note.isEmpty {
            Text(entry.note)
              .font(.system(.caption2, design: .serif))
              .opacity(0.8)
              .lineLimit(1)
              .minimumScaleFactor(0.75)
          }
        }
        Spacer(minLength: 0)
      }
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)

    case .accessoryInline:
      Text(entry.displayName)
        .font(.system(.caption, design: .serif))

    case .systemMedium:
      HStack(spacing: 14) {
        MongSumiMotifView(state: entry.state, isDark: effectiveDark, quiet: entry.quiet, size: 52, accented: isAccented)
          .widgetAccentable()
        VStack(alignment: .leading, spacing: 5) {
          HStack(spacing: 6) {
            if !entry.quiet && !isAccented {
              Circle()
                .fill(Color(hexString: entry.inkMoodHex, fallback: Color(red: 0.31, green: 0.43, blue: 0.39)))
                .frame(width: 7, height: 7)
            }
            Text(entry.solarTermName.isEmpty || entry.quiet ? entry.displayName : "\(entry.solarTermName) · \(entry.displayName)")
              .font(.system(.subheadline, design: .serif))
              .foregroundColor(primaryTextColor)
              .lineLimit(1)
              .minimumScaleFactor(0.75)
            if showSealDot && (entry.hasFreshMorningPostcard || entry.tone != "ink") {
              RoundedRectangle(cornerRadius: 2, style: .continuous)
                .fill(Color(red: 0.76, green: 0.29, blue: 0.17))
                .frame(width: 7, height: 7)
            }
          }
          let displayLine = entry.solarTermLine.isEmpty ? entry.note : entry.solarTermLine
          if !entry.quiet && !displayLine.isEmpty {
            Text(displayLine)
              .font(.system(.caption, design: .serif))
              .foregroundColor(secondaryTextColor)
              .lineLimit(2)
              .minimumScaleFactor(0.8)
          }
        }
        Spacer(minLength: 0)
      }
      .padding(14)
      .frame(maxWidth: .infinity, maxHeight: .infinity)

    default:
      // M3: contentMarginsDisabled()와 함께 141×141pt(Dynamic Type 확대 포함)에서 잘림 없는 단일 패딩·컴팩트 비율
      ZStack(alignment: .topTrailing) {
        VStack(spacing: 4) {
          MongSumiMotifView(state: entry.state, isDark: effectiveDark, quiet: entry.quiet, size: 44, accented: isAccented)
            .widgetAccentable()
          Text(entry.displayName)
            .font(.system(.caption, design: .serif))
            .foregroundColor(primaryTextColor)
            .lineLimit(1)
            .minimumScaleFactor(0.7)
          if !entry.quiet && !entry.note.isEmpty {
            Text(entry.note)
              .font(.system(.caption2, design: .serif))
              .foregroundColor(secondaryTextColor)
              .lineLimit(1)
              .minimumScaleFactor(0.7)
          }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)

        if showSealDot {
          RoundedRectangle(cornerRadius: 2, style: .continuous)
            .fill(Color(red: 0.72, green: 0.25, blue: 0.20))
            .frame(width: 6, height: 6)
            .padding(2)
        }
      }
      .padding(10)
      .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
  }
}

struct MongWidget: Widget {
  let kind = "MongWidget"

  var body: some WidgetConfiguration {
    configuredWidget
  }

  @WidgetConfigurationBuilder
  private var configuredWidget: some WidgetConfiguration {
    if #available(iOSApplicationExtension 17.0, *) {
      baseConfiguration.contentMarginsDisabled()
    } else {
      baseConfiguration
    }
  }

  private var baseConfiguration: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: MongProvider()) { entry in
      MongWidgetView(entry: entry)
    }
    .configurationDisplayName("mongmangE")
    .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular, .accessoryInline])
  }
}

@main
struct MongWidgets: WidgetBundle {
  var body: some Widget {
    MongWidget()
  }
}
