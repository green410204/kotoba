// 依照固定套件版本與 SHA-256 驗證辨識引擎，避免執行非預期的第三方內容。
export const files = {
  "ocr": [
    "tesseract.js@6.0.1/dist/tesseract.esm.min.js",
    "da6267cfe5036ae718a59eece3b5744a4655b0b8faa9f16259362b783d74c9bb"
  ],
  "worker": [
    "tesseract.js@6.0.1/dist/worker.min.js",
    "38645599043239c0eb6db08a6504a92dcdc292200535f3e9339cd77c4443b842"
  ],
  "core": [
    "tesseract.js-core@6.1.2/tesseract-core-lstm.wasm.js",
    "775a35df6f2ae100e02609443e6bd5cafcd07983dd6175454ca4a432a7730687"
  ],
  "chi_tra": [
    "@tesseract.js-data/chi_tra@1.0.0/4.0.0_best_int/chi_tra.traineddata.gz",
    "11fe2610dab05d8a880d02f193ce70203f4c4bbe061b987d5529a2c038a22743"
  ],
  "eng": [
    "@tesseract.js-data/eng@1.0.0/4.0.0_best_int/eng.traineddata.gz",
    "45b4cb346724ac1774f1c36f42f182b887bcdb28ebe63e6fff90ac41f3fcff91"
  ],
  "pdf": [
    "pdfjs-dist@4.10.38/build/pdf.min.mjs",
    "27fc2a057a00f92a4334ad06e17dbd7259912954e9fb7f76400bcca5fd190a9c"
  ],
  "pdfworker": [
    "pdfjs-dist@4.10.38/build/pdf.worker.min.mjs",
    "1baa1844c89c80a5b2797c916e75ab29254be46d8e9cb53cb6364d7aad84be36"
  ]
};
