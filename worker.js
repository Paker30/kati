import { pipeline } from "@huggingface/transformers";

const normalizeText = (text) => String(text ?? "")
    .replace(/\s+/g, " ")
    .trim()

const MODEL_ID = "Xenova/trocr-base-printed";

class ImageToTextPipeline {
    static task = 'image-to-text';
    static model = MODEL_ID;
    static instance = null;

    static getInstance(progressCallback = null) {
        this.instance ??= pipeline(this.task, this.model, {
            dtype: 'q8',
            progress_callback: progressCallback
        }).catch((err) => {
            this.instance = null;
            throw err;
        });

        return this.instance;
    }
}

const onProgress = (() => {
    let last = 0;
    return (progress) => {
        const now = performance.now();
        if (now - last < 250) return;
        last = now;
        self.postMessage({ status: "loading", progress: progress.progress });
    };
})();

self.addEventListener('message', ({ data }) => {
    if (!ImageToTextPipeline.instance) {
        self.postMessage({ status: "loading" });
    }
    ImageToTextPipeline.getInstance(onProgress)
        .then((ocr) => {
            self.postMessage({
                status: "recognizing"
            });
            return ocr(data.blob);
        })
        .then((output) => {
            const text = normalizeText(output?.[0]?.generated_text);

            if (text) {
                self.postMessage({
                    status: 'idle',
                    text
                });
            }
            else {
                return Promise.reject(new Error("No text recognized. Try moving closer."))
            }

        })
        .catch((error) => {
            console.error(`OCR error: ${error}`);
            self.postMessage({
                status: "error",
                error: String(error)
            });
        });
});