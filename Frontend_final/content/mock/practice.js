/**
 * MOCK ONLY — practice data in backend (snake_case) shapes, see config/api.js.
 */

const daysAgo = (d) => new Date(Date.now() - d * 86_400_000).toISOString();

/** GET /students/me/practice/history (seed; generated items are prepended by services). */
export function buildMockPracticeHistory() {
  return [
    { id: "sum-cnn", kind: "summary", title: "CNN / Neural Network", score: null, total: null, created_at: daysAgo(1) },
    { id: "quiz-nn-basics", kind: "quiz", title: "Neural Network Basics", score: 8, total: 10, created_at: daysAgo(2) },
  ];
}

/** GET /students/me/practice/catalog */
export const MOCK_CATALOG = {
  courses: [
    { id: "anndl", title: "Artificial Neural Network & Deep Learning" },
    { id: "ml", title: "Machine Learning" },
    { id: "nlp", title: "Natural Language Processing" },
  ],
  materials: [
    { id: "anndl-wk6-nn", title: "ANN&DL-Wk-6-Neural Networks", course_id: "anndl" },
    { id: "anndl-lec08-nn", title: "Lecture 08 — Neural Networks", course_id: "anndl" },
    { id: "anndl-wk5-cnn", title: "ANN&DL-Wk-5-Lec-9-10-CNN", course_id: "anndl" },
    { id: "ml-lec08-nn", title: "Lecture 08 - Neural Network", course_id: "ml" },
    { id: "ml-regularization", title: "Regularization & overfitting", course_id: "ml" },
    { id: "nlp-embeddings", title: "Word embeddings", course_id: "nlp" },
  ],
};

/** Summary content for GET /students/me/summaries/:id (detailed). */
export const MOCK_SUMMARY_CONTENT = {
  overview:
    "Neural networks learn complex patterns by passing signals forward, measuring error, and adjusting weights backward using gradients.",
  key_concepts: [
    "Forward pass — computes predictions layer by layer",
    "Loss function — measures prediction error",
    "Backpropagation — calculates gradients with the chain rule",
    "Gradient descent — updates weights against the gradient",
    "Activation functions — add non-linearity between layers",
  ],
  formula: { expression: "w ← w − η∇L(w)", note: "Smaller η = slower, stable learning" },
  exam_tip: "Be ready to derive one update step and explain vanishing gradients.",
  important_points: ["Activation functions enable non-linearity", "Normalization can stabilize training"],
  examples: [
    {
      title: "Forward pass & activation",
      lines: ["z = 0.6×0.5 + 0.4×(−0.25) + 0.1 = 0.30.", "ReLU(z) = max(0, z) = 0.30."],
    },
    {
      title: "Learning from error",
      lines: ["w′ = w − η∇L = 0.5 − 0.1×0.4 = 0.46.", "Backpropagation provides gradients for learning."],
    },
  ],
};

/** Question bank used to simulate an adaptive quiz. `answer` = correct option id. */
export const MOCK_QUIZ_BANK = [
  { id: "q-bp", topic: "backprop", text: "What is the main purpose of backpropagation in a neural network?", options: ["It removes the need for activation functions", "It computes how each weight contributes to the loss", "It randomly initializes the model weights", "It always guarantees the global minimum"], answer: 1 },
  { id: "q-chain-1", topic: "chain", text: "Backpropagation relies on which calculus rule to pass gradients through layers?", options: ["The chain rule", "The product rule", "The quotient rule", "L'Hôpital's rule"], answer: 0 },
  { id: "q-loss", topic: "loss", text: "What does a loss function measure?", options: ["The number of layers", "How far predictions are from the targets", "The learning rate", "Training time"], answer: 1 },
  { id: "q-vanish-1", topic: "vanish", text: "Which activation is most associated with vanishing gradients in deep networks?", options: ["ReLU", "Leaky ReLU", "Sigmoid", "Linear"], answer: 2 },
  { id: "q-grad-1", topic: "grad", text: "In w ← w − η∇L(w), what does η control?", options: ["The number of epochs", "The batch size", "The step size of each update", "The loss value"], answer: 2 },
  { id: "q-act-1", topic: "act", text: "Why are non-linear activation functions needed?", options: ["To let the network model non-linear relationships", "To speed up data loading", "To reduce the number of parameters", "To remove the bias term"], answer: 0 },
  { id: "q-chain-2", topic: "chain", text: "If y = f(g(x)), then dy/dx equals…", options: ["f′(x) + g′(x)", "f′(g(x)) · g′(x)", "f(x) · g(x)", "f′(x) / g′(x)"], answer: 1 },
  { id: "q-grad-2", topic: "grad", text: "Gradient descent moves the weights in which direction?", options: ["Along the gradient", "Opposite to the gradient", "In a random direction", "Perpendicular to the gradient"], answer: 1 },
  { id: "q-vanish-2", topic: "vanish", text: "Which change usually reduces vanishing gradients?", options: ["Adding more sigmoid layers", "Using a smaller batch size", "Removing bias terms", "Using ReLU activations"], answer: 3 },
  { id: "q-act-2", topic: "act", text: "What is ReLU(z) when z = −0.3?", options: ["0", "−0.3", "0.3", "1"], answer: 0 },
];

export const MOCK_QUIZ_TOPICS = {
  chain: { name: "Chain rule", short_label: "Chain" },
  loss: { name: "Loss functions", short_label: "Loss" },
  vanish: { name: "Vanishing gradients", short_label: "Vanish" },
  grad: { name: "Gradient descent", short_label: "Grad" },
  act: { name: "Activation functions", short_label: "Act." },
  backprop: { name: "Backpropagation", short_label: "Backprop" },
};

/** Flashcard bank; `category` matches FLASHCARD_CATEGORIES ids. */
export const MOCK_FLASHCARDS = [
  { id: "f1", category: "concepts", front: "What is a neural network?", back: "Layers of weighted units", explanation: "Inputs are combined with weights, passed through activations, and refined by training.", page: 3 },
  { id: "f2", category: "concepts", front: "What does the forward pass do?", back: "Computes predictions", explanation: "Signals flow input → hidden → output, layer by layer.", page: 5 },
  { id: "f3", category: "concepts", front: "What is backpropagation?", back: "Gradient computation via the chain rule", explanation: "It finds how much each weight contributed to the loss.", page: 11 },
  { id: "f4", category: "concepts", front: "What is an epoch?", back: "One full pass over the training data", explanation: "Training usually runs for many epochs.", page: 14 },
  { id: "f5", category: "concepts", front: "What is overfitting?", back: "Memorising training data", explanation: "The model performs well on training data but poorly on new data.", page: 18 },
  { id: "f6", category: "formulas", front: "What is the weighted sum of a neuron?", back: "z = Σ wᵢxᵢ + b", explanation: "Each input is scaled by its weight, then the bias is added.", page: 4 },
  { id: "f7", category: "formulas", front: "Define the sigmoid function.", back: "σ(z) = 1 / (1 + e⁻ᶻ)", explanation: "Squashes any value into the range (0, 1).", page: 7 },
  { id: "f8", category: "formulas", front: "Define ReLU.", back: "ReLU(z) = max(0, z)", explanation: "Passes positive values, zeroes out negatives.", page: 8 },
  { id: "f9", category: "formulas", front: "What is the gradient descent weight update rule?", back: "wₜ₊₁ = wₜ − η∇L(wₜ)", explanation: "Move each weight opposite the loss gradient, scaled by learning rate η.", page: 16 },
  { id: "f10", category: "examples", front: "z = 0.6×0.5 + 0.4×(−0.25) + 0.1 = ?", back: "0.30", explanation: "Multiply, add the products, then add the bias.", page: 9 },
  { id: "f11", category: "examples", front: "w = 0.5, η = 0.1, ∇L = 0.4. New w?", back: "0.46", explanation: "w′ = 0.5 − 0.1 × 0.4.", page: 17 },
  { id: "f12", category: "examples", front: "ReLU(−2) = ?", back: "0", explanation: "Negative inputs map to zero.", page: 8 },
  { id: "f13", category: "exam", front: "Why do deep sigmoid networks train slowly?", back: "Vanishing gradients", explanation: "Small derivatives multiply across layers and shrink toward zero.", page: 20 },
  { id: "f14", category: "exam", front: "What happens if η is too large?", back: "Training diverges or oscillates", explanation: "Updates overshoot the minimum.", page: 16 },
  { id: "f15", category: "exam", front: "Name one fix for vanishing gradients.", back: "ReLU / normalization / residuals", explanation: "Each keeps gradients from shrinking across layers.", page: 21 },
  { id: "f16", category: "diagrams", front: "Order the training loop steps.", back: "Forward → Loss → Backward → Update", explanation: "Repeat for every batch.", page: 12 },
  { id: "f17", category: "diagrams", front: "In which direction does error flow in backpropagation?", back: "Output → input", explanation: "Gradients are propagated backward through the layers.", page: 15 },
];
