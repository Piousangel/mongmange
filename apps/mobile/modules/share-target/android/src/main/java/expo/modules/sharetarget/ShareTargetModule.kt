// 공유 채널 직접 보내기 — Android(A2·V53). 인스타 스토리 = `com.instagram.share.ADD_TO_STORY`, 스레드·카톡 = 패키지 지정 `ACTION_SEND`.
// 파일은 expo-sharing의 FileProvider(`<applicationId>.SharingFileProvider`, cache·files 경로 포함)로 content:// 를 만들어 읽기 권한만 그 앱에 준다.
// 패키지 가시성 `<queries>` 3개는 plugins/withShareTarget.js가 넣는다. 네트워크는 쓰지 않는다. 던지지 않고 상태 문자열을 돌려준다.
package expo.modules.sharetarget

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.core.content.FileProvider
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

private const val STORY_ACTION = "com.instagram.share.ADD_TO_STORY"

private val PACKAGES = mapOf(
  "instagramStory" to "com.instagram.android",
  "threads" to "com.instagram.barcelona",
  "kakaotalk" to "com.kakao.talk",
)

class ShareTargetModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw IllegalStateException("no react context")

  private fun installed(pkg: String): Boolean =
    try {
      context.packageManager.getPackageInfo(pkg, 0)
      true
    } catch (e: Exception) {
      false
    }

  override fun definition() = ModuleDefinition {
    Name("ShareTarget")

    AsyncFunction("isInstalled") { target: String ->
      val pkg = PACKAGES[target]
      pkg != null && installed(pkg)
    }

    AsyncFunction("send") { target: String, fileUri: String, mimeType: String, appId: String ->
      val pkg = PACKAGES[target] ?: return@AsyncFunction "unsupported"
      if (!installed(pkg)) return@AsyncFunction "notInstalled"
      try {
        val path = Uri.parse(fileUri).path ?: return@AsyncFunction "failed"
        val shared = FileProvider.getUriForFile(context, "${context.packageName}.SharingFileProvider", File(path))
        val intent =
          if (target == "instagramStory") {
            Intent(STORY_ACTION).apply {
              setDataAndType(shared, mimeType)
              putExtra("source_application", appId)
            }
          } else {
            Intent(Intent.ACTION_SEND).apply {
              type = mimeType
              putExtra(Intent.EXTRA_STREAM, shared)
            }
          }
        intent.setPackage(pkg)
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        context.grantUriPermission(pkg, shared, Intent.FLAG_GRANT_READ_URI_PERMISSION)
        context.startActivity(intent)
        "sent"
      } catch (e: Exception) {
        "failed"
      }
    }
  }
}
