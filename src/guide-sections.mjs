export const guideGroups = [
  {label: "Get started", sections: [
    {id: "system", title: "System and available nodes", path: "/system/"},
    {id: "access", title: "Get access and sign in", path: "/access/"},
    {id: "storage", title: "Storage and data transfer", path: "/storage/"},
    {id: "software", title: "Software and containers", path: "/software/"},
  ]},
  {label: "Use the cluster", sections: [
    {id: "allocations", title: "Allocations and job charging", path: "/jobs/allocations/"},
    {id: "submit-jobs", title: "Submit and monitor jobs", path: "/jobs/submit/"},
    {id: "slurm", title: "Common Slurm commands", path: "/jobs/slurm/"},
    {id: "account", title: "Account and usage", path: "/account/"},
    {id: "open-ondemand", title: "Open OnDemand", path: "/open-ondemand/"},
    {id: "citations", title: "Citations and publications", path: "/citations/"},
  ]},
  {label: "Programs and policy", sections: [
    {id: "condo", title: "TSCC Condo", path: "/condo/"},
    {id: "hotel", title: "TSCC Hotel", path: "/hotel/"},
    {id: "nist-800-171", title: "TSCC NIST 800-171 Compliant Environment", path: "/nist-800-171/"},
  ]},
];

export const guideSections = guideGroups.flatMap(group => group.sections);
