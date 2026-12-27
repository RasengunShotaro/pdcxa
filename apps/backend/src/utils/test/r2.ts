const 使わない = (): never => {
  throw new Error("このテストでは画像の保存先を使わない");
};

export const テスト用の画像の保存先 = (): R2Bucket => ({
  head: 使わない,
  get: 使わない,
  put: 使わない,
  createMultipartUpload: 使わない,
  resumeMultipartUpload: 使わない,
  delete: 使わない,
  list: 使わない,
});
