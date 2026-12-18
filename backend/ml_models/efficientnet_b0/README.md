# EfficientNet-B0 Model Weights Setup

Place your fine-tuned Keras model and matching label index in this folder:

1. `freshvision_efficientnet_b0.keras` — Fine-tuned EfficientNet-B0 model accepting `(224, 224, 3)` RGB inputs with `preprocess_input` normalization.
2. `class_labels.json` — JSON array of class names ordered identically to the model softmax output, for example:

```json
[
  "fresh_apple",
  "rotten_apple",
  "fresh_banana",
  "rotten_banana",
  "fresh_orange",
  "rotten_orange",
  "fresh_tomato",
  "rotten_tomato"
]
```

If weights are not present, `/api/predict` returns HTTP `503` instead of fabricating predictions.
