// SAMPLE file — shows each question type. Agents: add to this list, don't remove existing questions.
QB.add({
  "subject": "DPP",
  "week": 1,
  "title": "Sample questions",
  "questions": [
    {
      "id": "DPP-W01-A001",
      "source": "agent",
      "type": "mcq",
      "topic": "Imputation",
      "difficulty": "easy",
      "q": "A numeric column has some missing values. Which simple imputation leaves the column's <b>mean</b> unchanged?",
      "options": ["Median imputation", "Mean imputation", "Mode imputation", "Replacing missing values with 0"],
      "answer": 1,
      "explanation": "Filling every gap with the mean adds values that are exactly equal to the mean, so the mean of the column does not move. Side effect: the variance shrinks, because the new values have zero deviation from the mean.",
      "optionNotes": [
        "In skewed data the median differs from the mean, so the mean shifts towards the median.",
        "Correct.",
        "The mode is generally not equal to the mean.",
        "Zeros pull the mean towards 0 unless the mean is already 0."
      ]
    },
    {
      "id": "DPP-W01-A002",
      "source": "agent",
      "type": "msq",
      "topic": "Data types",
      "difficulty": "medium",
      "q": "Which of the following attributes are <b>ordinal</b>?",
      "options": ["Customer satisfaction (Low / Medium / High)", "Blood group (A, B, AB, O)", "T-shirt size (S, M, L, XL)", "Temperature in °C"],
      "answer": [0, 2],
      "explanation": "Ordinal attributes are categories with a meaningful order but no fixed distance between them. Satisfaction levels and T-shirt sizes have an order; blood groups do not; temperature in °C is numeric (interval scale).",
      "optionNotes": [
        "Ordered categories — ordinal.",
        "No natural order — nominal.",
        "Ordered categories — ordinal.",
        "Numeric with equal intervals but no true zero — interval."
      ]
    },
    {
      "id": "DPP-W01-A003",
      "source": "agent",
      "type": "nat",
      "topic": "Normalization",
      "difficulty": "easy",
      "q": "A feature ranges from 20 to 80. Using min–max normalization to \\([0, 1]\\), what is the normalized value of 50?",
      "answer": 0.5,
      "tolerance": 0.001,
      "explanation": "\\[ x' = \\frac{x - \\min}{\\max - \\min} = \\frac{50 - 20}{80 - 20} = \\frac{30}{60} = 0.5 \\]"
    }
  ]
});
