# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Uncomment this to preserve the line number information for
# debugging stack traces.
-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile

# Preserve xlsx library and related JavaScript code
-keep class ** {
    public *;
}

# Keep XLSX/SheetJS library specifically
-keep class com.sheetjs.** { *; }
-keep class org.apache.poi.** { *; }
-keep class org.openxmlformats.** { *; }

# Keep all JavaScript-related code for Capacitor WebView
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep React Native bridge
-keep class com.facebook.react.** { *; }

# Keep all utility classes that might be used by XLSX
-keep class **.R$* { *; }
-keep class **.R { *; }

# Keep JavaScript interface methods
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep Capacitor plugins
-keep class com.capacitorjs.** { *; }
-keep @com.capacitorjs.core.annotation.CapacitorPlugin class * {
    public <methods>;
}
