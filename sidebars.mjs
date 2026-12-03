export default {
  guide: [
    "index",
    "system",
    "access",
    "storage",
    "software",
    {
      type: "category",
      label: "Running jobs",
      collapsed: false,
      items: ["allocations", "submit-jobs", "slurm"],
    },
    "account",
    "open-ondemand",
    "citations",
    {
      type: "category",
      label: "TSCC programs",
      collapsed: false,
      items: ["condo", "hotel", "nist-800-171"],
    },
  ],
};
