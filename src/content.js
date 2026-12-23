/**
 * All site copy and facts live here; pages read everything from this file.
 * Roles match resume/resume.html, the source of src/Assets/Anish_Rao_Toorpu_Resume.pdf.
 */
export const profile = {
  name: "Anish Rao Toorpu",
  firstName: "Anish",
  role: "AI Engineer",
  headline: "I build AI systems end to end, from the model to the screen people use.",
  intro:
    "I'm an AI engineer who builds agents, tunes language models and ships the full stack around them.",
  email: "anishtoorpu7@gmail.com",
  github: "https://github.com/Anish7-anish",
  linkedin: "https://www.linkedin.com/in/anish-rao-toorpu/",
};

export const about = {
  title: "I treat AI work like software.",
  paragraphs: [
    "I build the agents and models, the services and data pipelines behind them, and the interface people use them through.",
    "Right now I'm on contract at Vanguard, working as an AI engineer in build management. I also set up Claude Code workflows for the team and build skills and agents for developers.",
    "Before that I built both halves of a healthcare AI product at iSimcha: language models tuned on medical text, and the React and Google Cloud application around them.",
    "I came to the US for my master's at NC State, where I also built an LSTM anomaly detection system for a water treatment facility.",
  ],
  offHours: ["Playing Valorant", "Playing cricket", "Watching movies"],
  quote: { text: "I have always believed that process is more important than results.", by: "MS Dhoni" },
  education: [
    { degree: "Master of Computer Science", school: "North Carolina State University, Raleigh", date: "August 2023 to May 2025, GPA 4.0/4.0" },
    { degree: "Bachelor of Technology in Artificial Intelligence", school: "Anurag University, Hyderabad, India", date: "August 2019 to July 2023, GPA 8.66/10" },
  ],
};

/** Topic clusters. Each term is one labelled point in the field. */
export const clusters = [
  { id: "language", name: "Language models", note: "Tuning and running models on real text.", terms: [["fine-tuning", "LLM fine-tuning"], ["gpt", "GPT models"], ["bedrock", "Amazon Bedrock"], ["litellm", "LiteLLM"], ["medical-text", "Medical text"], ["translation", "Translation"], ["summaries", "Summary generation"], ["classification", "Text classification"]] },
  { id: "agents", name: "Agents and retrieval", note: "Workflows that plan, call tools and look things up.", terms: [["agents", "Developer agents"], ["claude-code", "Claude Code"], ["skills", "Claude skills"], ["langchain", "LangChain"], ["langgraph", "LangGraph"], ["rag", "RAG"], ["chunking", "Chunking"]] },
  { id: "deep-learning", name: "Machine learning", note: "Models that watch, predict and flag.", terms: [["lstm", "LSTM"], ["anomaly", "Anomaly detection"], ["forecasting", "Forecasting"], ["pytorch", "PyTorch"], ["tensorflow", "TensorFlow"], ["keras", "Keras"], ["scikit-learn", "scikit-learn"], ["xgboost", "XGBoost"]] },
  { id: "full-stack", name: "Full stack", note: "The product around the model.", terms: [["react", "React"], ["typescript", "TypeScript"], ["fastapi", "FastAPI"], ["graphql", "GraphQL"], ["oauth", "OAuth 2.0"], ["cloud-functions", "Cloud Functions"], ["firestore", "Firestore"]] },
  { id: "data", name: "Data", note: "Pipelines that feed all of it.", terms: [["python", "Python"], ["sql", "SQL"], ["etl", "ETL pipelines"], ["pyspark", "PySpark"], ["airflow", "Airflow"], ["bigquery", "BigQuery"], ["databricks", "Databricks"], ["snowflake", "Snowflake"]] },
  { id: "delivery", name: "Delivery", note: "Shipping it and knowing when it breaks.", terms: [["build", "Build management"], ["docker", "Docker"], ["kubernetes", "Kubernetes"], ["aws", "AWS"], ["gcp", "Google Cloud"], ["mlflow", "MLflow"], ["github-actions", "GitHub Actions"], ["monitoring", "Monitoring"]] },
].map((cluster) => ({ ...cluster, terms: cluster.terms.map(([id, label]) => ({ id, label })) }));

export const terms = clusters.flatMap((cluster) => cluster.terms.map((term) => ({ ...term, cluster: cluster.id })));

/** Public repositories. Facts come from each repo's README. */
export const repos = [
  { id: "personal-rag", title: "Personal RAG app", summary: "Upload documents about yourself, then ask questions about them. Retrieval runs locally against a SQLite corpus; Groq writes the answer and Ollama is the local fallback.", stack: ["Python", "FastAPI", "SQLite", "React"], code: "https://github.com/Anish7-anish/personal-rag-model", terms: ["rag", "chunking", "fastapi"] },
  { id: "btec", title: "Water treatment anomaly detection", summary: "An LSTM watches time series data from NC State's BTEC water treatment facility, flags unusual patterns with dynamic thresholds and emails an alert when the state changes.", stack: ["Python", "LSTM", "GraphQL"], code: "https://github.com/Anish7-anish/BTEC-State-Detection", terms: ["lstm", "anomaly", "graphql", "monitoring"] },
  { id: "microgrid", title: "Microgrid demand forecaster", summary: "Multivariate forecasting of hourly and daily energy demand, using weather, time of day and holidays.", stack: ["Python", "Jupyter"], code: "https://github.com/Anish7-anish/Smart-Energy-Demand-Forecaster-for-Microgrids", terms: ["forecasting", "python"] },
  { id: "security", title: "Security vulnerability dashboard", summary: "Explores a 389 MB vulnerability dataset in the browser. An Express and MongoDB API pages the data and a virtual list keeps thousands of rows smooth.", stack: ["TypeScript", "React", "Express", "MongoDB"], code: "https://github.com/Anish7-anish/security-vuln-dashboard", demo: "https://security-vuln-dashboard.vercel.app", terms: ["react", "typescript"] },
];

/** Newest first. */
export const roles = [
  {
    id: "vanguard",
    title: "AI Engineer",
    company: "Vanguard",
    location: "Contract",
    start: "May 2026",
    end: "Present",
    terms: ["build", "langchain", "langgraph", "bedrock", "aws", "claude-code", "agents"],
    points: [
      "Work as an AI engineer in build management, developing and supporting a Vanguard application.",
      "Develop multi-step agent workflows with LangChain and LangGraph.",
      "Deploy AI workflows on AWS, with Amazon Bedrock serving the models.",
      "Set up Claude Code workflows for the team and help engineers use them in daily development.",
      "Build agents and Claude Code skills for developers, along with business skills that capture how specific teams work.",
    ],
  },
  {
    id: "isimcha",
    title: "Full Stack AI Engineer",
    company: "iSimcha",
    start: "May 2025",
    end: "May 2026",
    terms: ["fine-tuning", "litellm", "medical-text", "react", "cloud-functions", "firestore"],
    points: [
      "Fine-tuned language models on healthcare data, cutting perplexity by 18% and translating complex medical terms more accurately.",
      "Integrated LiteLLM to handle the application's inference calls.",
      "Built the application's front end in React and TypeScript for LLM-powered summary generation.",
      "Wrote the Python functions that generate the summaries, raising end-to-end processing throughput by 30%.",
      "Wrote and deployed Google Cloud Functions that run the model workflows and store their results in Firestore.",
      "Added scheduled data preparation and quality checks that produce weekly analytics views.",
    ],
  },
  {
    id: "ncsu-ai",
    title: "AI Engineer",
    company: "NC State University",
    location: "Raleigh, NC",
    start: "May 2025",
    end: "Present",
    terms: ["gpt", "classification", "oauth", "python", "react"],
    points: [
      "Built GPT-based models that classify more than 500 course objectives with 85% accuracy, finding measurable goals and accessibility gaps against QM standards.",
      "Built a secure Python backend that extracts course data from Moodle, using OAuth 2.0 tokens and full two-factor compliance, and cut manual auditing time by 60%.",
      "Built an encrypted React interface that gives course designers feedback in real time, making reviews 40% more efficient.",
    ],
  },
  {
    id: "ncsu-ml",
    title: "AI/ML Engineer",
    company: "NC State University",
    location: "Raleigh, NC",
    start: "Sep 2023",
    end: "May 2025",
    terms: ["lstm", "anomaly", "etl", "graphql", "docker", "kubernetes"],
    points: [
      "Built an LSTM anomaly detection system for the water purification process at the BTEC water treatment facility, improving operational efficiency by 40%.",
      "Designed it so pressure levels could be adjusted automatically instead of by hand.",
      "Built dashboards and automatic email alerts so staff could step in early, improving system reliability by 25%.",
      "Built Python and SQL pipelines for large sensor datasets, halving manual work and improving data accuracy.",
      "Secured token retrieval and improved GraphQL request handling, reducing data retrieval issues by 30%.",
      "Packaged the services with Docker and Kubernetes, cutting deployment time by 40%, and shortened release cycles with AWS CodePipeline and GitHub Actions.",
    ],
  },
];
