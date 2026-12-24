// Options
const pixelDistance = 4;
const MAX_PIXELS = 5000;
const OPERATIONS_PER_FRAME = 1500;

// Default sample image
const DEFAULT_IMAGE = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420">
    <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#172554"/>
            <stop offset="100%" stop-color="#a855f7"/>
        </linearGradient>
    </defs>
    <rect width="640" height="420" fill="url(#sky)"/>
    <circle cx="480" cy="100" r="55" fill="#fef08a"/>
    <path d="M0 300 L160 130 L320 300 Z" fill="#334155"/>
    <path d="M170 300 L390 100 L640 340 L640 420 L0 420 Z" fill="#1e293b"/>
    <path d="M0 340 Q150 270 300 340 T640 320 V420 H0 Z" fill="#0f766e"/>
    <path d="M0 380 Q160 330 320 380 T640 365 V420 H0 Z" fill="#164e63"/>
</svg>
`)}`;

// Global variables
let sortingCanvas;
let sortingCtx;
let originalCanvas;
let originalCtx;

let imgData;
let originalData;

let imgWidth;
let imgHeight;

let imageLoaded = false;
let isRunning = false;
let isComplete = false;

let animation;
let sorter;
let currentImageUrl = DEFAULT_IMAGE;
let uploadedImageUrl = null;

// Sorting algorithms
const sortingAlgorithms = {
    bubble: bubbleSort,
    insertion: insertionSort,
    selection: selectionSort,
    merge: mergeSort,
    quick: quickSort
};

let sortingAlgorithm = sortingAlgorithms.quick;

// Initialize
document.addEventListener("DOMContentLoaded", () => {
    sortingCanvas = document.getElementById("sorting");
    sortingCtx = sortingCanvas.getContext("2d");

    originalCanvas = document.getElementById("original-canvas");
    originalCtx = originalCanvas.getContext("2d");

    document.getElementById("start-button").addEventListener("click", startSorting);

    document.getElementById("pause-button").addEventListener("click", pauseSorting);

    document.getElementById("reset-button").addEventListener("click", resetSorting);

    document.getElementById("sorting-algorithm").addEventListener("change", (e) => {
        sortingAlgorithm = sortingAlgorithms[e.target.value];
        resetSorting();
    });

    document.getElementById("image").addEventListener("change", (e) => {
        const image = e.target.files[0];

        if (!image) return;

        if (uploadedImageUrl) {
            URL.revokeObjectURL(uploadedImageUrl);
        }

        uploadedImageUrl = URL.createObjectURL(image);
        currentImageUrl = uploadedImageUrl;

        loadImage(currentImageUrl);
    });

    loadImage(DEFAULT_IMAGE);
});

// Load image
function loadImage(url) {
    pauseSorting();

    imageLoaded = false;
    isComplete = false;
    sorter = undefined;

    setStatus("Loading image...", "loading");

    const img = new Image();

    img.onload = function () {
        const scale = Math.min(
            1,
            Math.sqrt(MAX_PIXELS / (img.width * img.height)),
            140 / img.width,
            100 / img.height
        );

        imgWidth = Math.max(1, Math.floor(img.width * scale));
        imgHeight = Math.max(1, Math.floor(img.height * scale));

        originalCanvas.width = imgWidth;
        originalCanvas.height = imgHeight;

        sortingCanvas.width = imgWidth;
        sortingCanvas.height = imgHeight;

        originalCtx.drawImage(img, 0, 0, imgWidth, imgHeight);

        originalData = originalCtx.getImageData(
            0,
            0,
            imgWidth,
            imgHeight
        );

        resetSorting();

        imageLoaded = true;

        setStatus("Image ready. Press Start to begin.", "ready");
    };

    img.onerror = function () {
        setStatus("Unable to load this image.", "error");
    };

    img.src = url;
}

// Reset image
function resetSorting() {
    pauseSorting();

    if (!imageLoaded && !originalData) return;

    if (originalData) {
        imgData = new ImageData(
            new Uint8ClampedArray(originalData.data),
            originalData.width,
            originalData.height
        );

        sortingCtx.putImageData(imgData, 0, 0);
    }

    sorter = undefined;
    isComplete = false;

    setStatus("Ready to sort.", "ready");
}

// Start sorting
function startSorting() {
    if (!imageLoaded || isRunning) return;

    if (isComplete) {
        resetSorting();
    }

    if (!sorter) {
        sorter = sortingAlgorithm(imgData.data);
    }

    isRunning = true;

    setStatus("Sorting in progress...", "active");

    animation = requestAnimationFrame(draw);
}

// Pause sorting
function pauseSorting() {
    if (animation) {
        cancelAnimationFrame(animation);
        animation = undefined;
    }

    if (isRunning) {
        isRunning = false;
        setStatus("Sorting paused.", "paused");
    }
}

// Animation loop
function draw() {
    if (!isRunning || !sorter) return;

    let operations = 0;

    while (operations < OPERATIONS_PER_FRAME) {
        const result = sorter.next();

        if (result.done) {
            isRunning = false;
            isComplete = true;
            sorter = undefined;

            sortingCtx.putImageData(imgData, 0, 0);

            setStatus("Sorting completed!", "complete");

            animation = undefined;
            return;
        }

        operations++;
    }

    sortingCtx.putImageData(imgData, 0, 0);

    animation = requestAnimationFrame(draw);
}

// Brightness comparison
function comparison(array, index) {
    return (
        array[index] +
        array[index + 1] +
        array[index + 2]
    );
}

// Swap two pixels
function swapPixel(array, first, second) {
    if (first === second) return;

    const firstIndex = first * pixelDistance;
    const secondIndex = second * pixelDistance;

    for (let i = 0; i < pixelDistance; i++) {
        const temp = array[firstIndex + i];

        array[firstIndex + i] = array[secondIndex + i];
        array[secondIndex + i] = temp;
    }
}

// Bubble Sort
function* bubbleSort(array) {
    const length = array.length / pixelDistance;

    for (let end = length - 1; end > 0; end--) {
        for (let i = 0; i < end; i++) {
            if (
                comparison(array, i * pixelDistance) >
                comparison(array, (i + 1) * pixelDistance)
            ) {
                swapPixel(array, i, i + 1);
            }

            yield;
        }
    }
}

// Selection Sort
function* selectionSort(array) {
    const length = array.length / pixelDistance;

    for (let i = 0; i < length - 1; i++) {
        let minIndex = i;

        for (let j = i + 1; j < length; j++) {
            if (
                comparison(array, j * pixelDistance) <
                comparison(array, minIndex * pixelDistance)
            ) {
                minIndex = j;
            }

            yield;
        }

        swapPixel(array, i, minIndex);
    }
}

// Insertion Sort
function* insertionSort(array) {
    const length = array.length / pixelDistance;

    for (let i = 1; i < length; i++) {
        const key = array.slice(
            i * pixelDistance,
            (i + 1) * pixelDistance
        );

        const keyBrightness =
            key[0] + key[1] + key[2];

        let j = i - 1;

        while (
            j >= 0 &&
            comparison(array, j * pixelDistance) > keyBrightness
        ) {
            const source = j * pixelDistance;
            const destination = (j + 1) * pixelDistance;

            for (let k = 0; k < pixelDistance; k++) {
                array[destination + k] = array[source + k];
            }

            j--;

            yield;
        }

        for (let k = 0; k < pixelDistance; k++) {
            array[(j + 1) * pixelDistance + k] = key[k];
        }

        yield;
    }
}

// Quick Sort
function* quickSort(array) {
    const length = array.length / pixelDistance;
    const stack = [[0, length - 1]];

    while (stack.length > 0) {
        const [low, high] = stack.pop();

        if (low >= high) continue;

        const pivot = comparison(array, high * pixelDistance);

        let i = low - 1;

        for (let j = low; j < high; j++) {
            if (comparison(array, j * pixelDistance) <= pivot) {
                i++;
                swapPixel(array, i, j);
            }

            yield;
        }

        const pivotIndex = i + 1;

        swapPixel(array, pivotIndex, high);

        if (pivotIndex - 1 > low) {
            stack.push([low, pivotIndex - 1]);
        }

        if (pivotIndex + 1 < high) {
            stack.push([pivotIndex + 1, high]);
        }

        yield;
    }
}

// Merge Sort
function* mergeSort(array) {
    const length = array.length / pixelDistance;

    for (let width = 1; width < length; width *= 2) {
        for (let left = 0; left < length; left += width * 2) {
            const mid = Math.min(left + width, length);
            const right = Math.min(left + width * 2, length);

            let i = left;
            let j = mid;
            let output = 0;

            const merged = new Uint8ClampedArray(
                (right - left) * pixelDistance
            );

            while (i < mid && j < right) {
                const leftBrightness =
                    comparison(array, i * pixelDistance);

                const rightBrightness =
                    comparison(array, j * pixelDistance);

                let selected;

                if (leftBrightness <= rightBrightness) {
                    selected = i++;
                } else {
                    selected = j++;
                }

                const source = selected * pixelDistance;

                for (let k = 0; k < pixelDistance; k++) {
                    merged[output * pixelDistance + k] =
                        array[source + k];
                }

                output++;
                yield;
            }

            while (i < mid) {
                for (let k = 0; k < pixelDistance; k++) {
                    merged[output * pixelDistance + k] =
                        array[i * pixelDistance + k];
                }

                i++;
                output++;
                yield;
            }

            while (j < right) {
                for (let k = 0; k < pixelDistance; k++) {
                    merged[output * pixelDistance + k] =
                        array[j * pixelDistance + k];
                }

                j++;
                output++;
                yield;
            }

            for (let k = 0; k < merged.length; k++) {
                array[left * pixelDistance + k] = merged[k];
            }

            yield;
        }
    }
}

// Status display
function setStatus(message, type) {
    const status = document.getElementById("status");
    const dot = document.getElementById("status-dot");

    status.textContent = message;

    dot.className = "status-dot";

    if (type === "active") {
        dot.classList.add("active");
    } else if (type === "paused") {
        dot.classList.add("paused");
    } else if (type === "complete") {
        dot.classList.add("complete");
    }
}