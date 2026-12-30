export const WORKFLOW_STAGES = [
    { key: 'CREATE_PROJECT', label: 'Create Project', progress: 10, status: 'DRAFT' },
    { key: 'REQUIREMENT_DISCOVERY', label: 'Requirement Discovery', progress: 20, status: 'DISCOVERY' },
    { key: 'PROJECT_UNDERSTANDING', label: 'Project Understanding', progress: 30, status: 'UNDERSTANDING' },
    { key: 'ARCHITECTURE_SESSION', label: 'Architecture Session', progress: 45, status: 'ARCHITECTURE' },
    { key: 'BLUEPRINT_GENERATION', label: 'Blueprint Generation', progress: 60, status: 'GENERATING' },
    { key: 'REVIEW', label: 'Review', progress: 72, status: 'REVIEW' },
    { key: 'APPROVAL', label: 'Approval', progress: 80, status: 'APPROVED' },
    { key: 'DEVELOPER_PACKAGE', label: 'Developer Package', progress: 88, status: 'PACKAGE_READY' },
    { key: 'EXPORT', label: 'Export', progress: 95, status: 'EXPORTED' },
    { key: 'COMPLETION', label: 'Completion', progress: 100, status: 'COMPLETED' },
];
//# sourceMappingURL=types.js.map