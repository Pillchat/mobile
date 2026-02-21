// // mobile/app/index.tsx
// import { useLocalSearchParams, useRouter } from "expo-router";
// import React, { useEffect, useRef } from "react";
// import { View } from "react-native";
// import WebView from "react-native-webview";

// export default function WebScreen() {
//   const webviewRef = useRef<any>(null);
//   const router = useRouter();
//   // useLocalSearchParams로 camera에서 보낸 base64 받음
//   const { base64 } = useLocalSearchParams<{ base64?: string }>();

//   // base64가 들어오면 WebView에 inject
//   useEffect(() => {
//     if (base64 && webviewRef.current) {
//       // data URI 형태의 base64를 window.onNativeCameraResult로 보냄
//       webviewRef.current.injectJavaScript(`
//         if (window.onNativeCameraResult) {
//           window.onNativeCameraResult("${base64}");
//         }
//         true;
//       `);
//       // 전달 후 URL 파라미터 제거(선택). 여기선 router.replace로 쿼리 제거
//       router.replace("/");
//     }
//   }, [base64, router]);

//   return (
//     <View style={{ flex: 1 }}>
//       <WebView
//         ref={webviewRef}
//         // **개발중**: 여기에 Vercel preview URL 또는 develop용 배포 URL 넣어 테스트
//         source={{ uri: "https://pillchat-tau.vercel.app" }}
//         javaScriptEnabled
//         originWhitelist={["*"]}
//         onMessage={(event) => {
//           try {
//             const data = JSON.parse(event.nativeEvent.data);
//             if (data?.type === "OPEN_CAMERA") {
//               // 메시지 받으면 /camera로 이동
//               router.push("/camera");
//             }
//           } catch (e) {
//             console.warn("onMessage parse error", e);
//           }
//         }}
//       />
//     </View>
//   );
// }

// Mobile/app/index.tsx
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useRef } from "react";
import { StatusBar, View } from "react-native";
import WebView from "react-native-webview";
import { CameraDataStore } from "../store/cameraStore";

export default function WebScreen() {
  const webviewRef = useRef<WebView>(null);
  const router = useRouter();

  // 카메라 화면에서 돌아왔을 때 실행됨
  useFocusEffect(
    useCallback(() => {
      const base64Data = CameraDataStore.getData();

      if (base64Data && webviewRef.current) {
        // 웹뷰로 데이터 주입
        const injectScript = `
          (function() {
            if (window.onNativeCameraResult) {
              window.onNativeCameraResult("${base64Data}");
            } else {
              // 혹시 함수가 아직 로드 안되었을 경우를 대비해 이벤트로도 발송
              window.postMessage(JSON.stringify({ 
                type: 'CAMERA_RESULT', 
                payload: "${base64Data}" 
              }), "*");
            }
          })();
        `;
        webviewRef.current.injectJavaScript(injectScript);
      }
    }, []),
  );

  return (
    <View style={{ flex: 1, paddingTop: StatusBar.currentHeight || 40 }}>
      <WebView
        ref={webviewRef}
        source={{ uri: "https://pillchat-tau.vercel.app" }}
        javaScriptEnabled
        domStorageEnabled
        originWhitelist={["*"]}
        // 웹 -> 네이티브 메시지 수신
        onMessage={(event) => {
          try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.type === "OPEN_CAMERA") {
              router.push("/camera");
            }
          } catch (e) {
            console.warn("Message parsing error", e);
          }
        }}
      />
    </View>
  );
}
