Pod::Spec.new do |s|
  s.name           = 'ShareTarget'
  s.version        = '1.0.0'
  s.summary        = 'Direct share to Instagram Stories (pasteboard + URL scheme) for mongmangE'
  s.description    = 'Local Expo module, no third-party SDK. Off by default behind the JS flag shareDirect.'
  s.license        = { :type => 'UNLICENSED' }
  s.author         = 'mongmangE'
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'UIKit'

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
