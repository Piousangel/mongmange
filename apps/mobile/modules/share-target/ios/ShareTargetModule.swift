// 공유 채널 직접 보내기 — iOS(A2·V53). 인스타 스토리만 집어 보낼 수 있다(대지 + URL 스킴). 스레드·카톡은 iOS에 SDK 없이 집어 보낼 길이 없어 'unsupported'
// (버튼은 JS가 OS 시트로 돌린다). Info.plist `LSApplicationQueriesSchemes`의 `instagram-stories`는 plugins/withShareTarget.js가 넣는다.
// 대지는 5분 뒤 스스로 사라지는 pasteboard 항목이고, 네트워크는 쓰지 않는다.
import ExpoModulesCore
import UIKit

private let storyScheme = "instagram-stories"
private let backgroundKey = "com.instagram.sharedSticker.backgroundImage"
private let pasteboardTTL: TimeInterval = 300

public class ShareTargetModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ShareTarget")

    // iOS는 인스타 스토리만 확인할 수 있다. 나머지는 false
    // UIApplication은 메인 큐에서만 — runOnQueue는 AsyncFunction에만 있어 isInstalled도 AsyncFunction(JS에서는 Promise)
    AsyncFunction("isInstalled") { (target: String) -> Bool in
      guard target == "instagramStory", let url = URL(string: "\(storyScheme)://share") else { return false }
      return UIApplication.shared.canOpenURL(url)
    }.runOnQueue(.main)

    AsyncFunction("send") { (target: String, fileUri: String, mimeType: String, appId: String, promise: Promise) in
      guard target == "instagramStory" else {
        promise.resolve("unsupported")
        return
      }
      guard let url = URL(string: "\(storyScheme)://share?source_application=\(appId)"),
            UIApplication.shared.canOpenURL(url) else {
        promise.resolve("notInstalled")
        return
      }
      guard let fileUrl = URL(string: fileUri), fileUrl.isFileURL, let data = try? Data(contentsOf: fileUrl) else {
        promise.resolve("failed")
        return
      }
      UIPasteboard.general.setItems(
        [[backgroundKey: data]],
        options: [.expirationDate: Date().addingTimeInterval(pasteboardTTL)]
      )
      UIApplication.shared.open(url, options: [:]) { ok in
        promise.resolve(ok ? "sent" : "failed")
      }
    }.runOnQueue(.main)
  }
}
