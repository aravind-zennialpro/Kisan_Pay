import { OCRResult } from "../types";

export async function performOCR(base64Image: string): Promise<OCRResult> {
  try {
    const response = await fetch('/api/ocr', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ image: base64Image }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to process image");
    }

    return await response.json();
  } catch (error) {
    console.error("OCR Service Error:", error);
    throw error;
  }
}
