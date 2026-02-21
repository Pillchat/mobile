// 간단한 Singleton 객체로 데이터를 메모리에 보관합니다.
export const CameraDataStore = {
  data: null as string | null,
  setData(base64: string) {
    this.data = base64;
  },
  getData() {
    const temp = this.data;
    this.data = null; // 가져간 후 즉시 초기화 (중복 방지)
    return temp;
  },
};
