/**
 * MOCK ONLY — AI tutor conversation in backend (snake_case) Message shape,
 * see config/api.js (tutor.*).
 */

export const MOCK_TUTOR_COURSE = { id: "anndl", title: "Artificial Neural Networks & Deep Learning" };

export function buildMockConversation() {
  return [
    {
      id: "m1",
      role: "user",
      text: null,
      attachments: [
        { id: "a1", kind: "image", url: "/images/mock/handwritten-notes.svg", name: "derivative-notes.jpg" },
      ],
      blocks: [],
    },
    {
      id: "m2",
      role: "user",
      text: "Can you explain how this derivative is used to update weights ?",
      attachments: [],
      blocks: [],
    },
    {
      id: "m3",
      role: "assistant",
      text: null,
      attachments: [],
      blocks: [
        { type: "heading", text: "How are weights updated during backpropagation?" },
        {
          type: "paragraph",
          text: "Each weight moves in the direction that reduces the loss. Backpropagation calculates the gradient, and gradient descent scales that change by the learning rate.",
        },
        { type: "formula", expression: "w(new) = w(old) − η · ∂L/∂w", legend: "η = learning rate · ∂L/∂w = loss gradient" },
        {
          type: "figure",
          image_url: "/images/mock/backprop-diagram.svg",
          tag: "Supporting diagram",
          caption: "Error flows backward; updates flow to each weight",
          source: { label: "Lecture 08 · p. 15", material_id: "anndl-lec08-nn", page: 15 },
        },
      ],
    },
  ];
}

/** Canned reply used in mock mode for any new question. */
export function buildMockReply(question) {
  return {
    id: `r-${Date.now()}`,
    role: "assistant",
    text: null,
    attachments: [],
    blocks: [
      { type: "heading", text: "Here’s what your course material says" },
      {
        type: "paragraph",
        text: `You asked: “${question}”. In mock mode this is a placeholder answer — once the tutor API is connected, the reply will be generated from your uploaded course materials with page-level citations.`,
      },
    ],
  };
}
