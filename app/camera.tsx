// import { CameraView, useCameraPermissions } from "expo-camera";
// import * as ImageManipulator from "expo-image-manipulator";
// import { useRouter } from "expo-router";
// import { useEffect, useRef } from "react";
// import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

// export default function CameraScreen() {
//   const cameraRef = useRef<CameraView>(null);
//   const [permission, requestPermission] = useCameraPermissions();
//   const router = useRouter();

//   // ✅ 마운트 시 권한 요청
//   useEffect(() => {
//     if (!permission) return;
//     if (!permission.granted) {
//       requestPermission();
//     }
//   }, [permission, requestPermission]);

//   // 아직 권한 상태 로딩 중
//   if (!permission) {
//     return <View />;
//   }

//   // 권한 거부됨
//   if (!permission.granted) {
//     return (
//       <View style={styles.center}>
//         <Text style={{ color: "white" }}>카메라 권한이 필요합니다.</Text>
//       </View>
//     );
//   }

//   const capture = async () => {
//     const photo = await cameraRef.current?.takePictureAsync({
//       quality: 1,
//     });

//     if (!photo) return;

//     const cropped = await ImageManipulator.manipulateAsync(
//       photo.uri,
//       [
//         {
//           crop: {
//             originX: 0,
//             originY: photo.height * 0.2,
//             width: photo.width,
//             height: photo.height * 0.6,
//           },
//         },
//       ],
//       { base64: true },
//     );

//     router.replace({
//       pathname: "/",
//       params: { base64: `data:image/png;base64,${cropped.base64}` },
//     });
//   };

//   return (
//     <View style={{ flex: 1 }}>
//       <CameraView ref={cameraRef} style={{ flex: 1 }} facing="back" />
//       <View style={styles.frame} />
//       <TouchableOpacity style={styles.btn} onPress={capture}>
//         <Text>촬영</Text>
//       </TouchableOpacity>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   frame: {
//     position: "absolute",
//     top: "20%",
//     left: "10%",
//     width: "80%",
//     height: "60%",
//     borderWidth: 2,
//     borderColor: "white",
//   },
//   btn: {
//     position: "absolute",
//     bottom: 40,
//     alignSelf: "center",
//     backgroundColor: "white",
//     padding: 16,
//     borderRadius: 50,
//   },
//   center: {
//     flex: 1,
//     justifyContent: "center",
//     alignItems: "center",
//     backgroundColor: "black",
//   },
// });

import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImageManipulator from "expo-image-manipulator";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { CameraDataStore } from "../store/cameraStore"; // 경로에 맞게 수정해주세요

export default function CameraScreen() {
  const cameraRef = useRef<any>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [isProcessing, setIsProcessing] = useState(false);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      if (!permission) return;
      if (!permission.granted) {
        try {
          await requestPermission();
        } catch (err) {
          console.warn("권한 요청 실패:", err);
        }
      }
    })();
  }, [permission, requestPermission]);

  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#ffffff" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={{ color: "white", marginBottom: 12, textAlign: "center" }}>
          카메라 권한이 필요합니다.
        </Text>
        <TouchableOpacity
          style={styles.btn}
          onPress={() => Linking.openSettings()}
        >
          <Text>설정으로 이동</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btn, { marginTop: 10 }]}
          onPress={() => router.back()}
        >
          <Text>뒤로</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const capture = async () => {
    if (!cameraRef.current || isProcessing) return;
    setIsProcessing(true);

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        skipProcessing: false,
      });

      // OCR 최적화 및 압축
      const cropped = await ImageManipulator.manipulateAsync(
        photo.uri,
        [
          {
            crop: {
              originX: 0,
              originY: Math.round(photo.height * 0.2),
              width: photo.width,
              height: Math.round(photo.height * 0.6),
            },
          },
          // 가로 폭을 제한하여 용량 대폭 감소 (OCR에는 1080px 정도면 충분)
          { resize: { width: 1080 } },
        ],
        {
          base64: true,
          compress: 0.6,
          format: ImageManipulator.SaveFormat.JPEG,
        },
      );

      const dataUri = `data:image/jpeg;base64,${cropped.base64}`;

      // Store에 저장하고 뒤로가기
      CameraDataStore.setData(dataUri);
      router.back();
    } catch (err) {
      Alert.alert("오류", "촬영 처리 중 문제가 발생했습니다.");
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: "black" }}>
      <CameraView ref={cameraRef} style={{ flex: 1 }} facing="back" />
      <View style={styles.frame} pointerEvents="none" />
      <TouchableOpacity
        style={styles.captureBtn}
        onPress={capture}
        disabled={isProcessing}
      >
        {isProcessing ? <ActivityIndicator color="black" /> : <Text>촬영</Text>}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    position: "absolute",
    top: "20%",
    left: "10%",
    width: "80%",
    height: "60%",
    borderWidth: 2,
    borderColor: "white",
  },
  captureBtn: {
    position: "absolute",
    bottom: 40,
    alignSelf: "center",
    backgroundColor: "white",
    padding: 16,
    borderRadius: 50,
  },
  btn: {
    padding: 12,
    backgroundColor: "white",
    borderRadius: 8,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "black",
  },
});
