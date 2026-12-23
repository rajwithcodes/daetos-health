import axe from "axe-core";

import { expect } from "vitest";

export async function expectNoAccessibilityViolations(
    container
) {
    const results = await axe.run(container, {
        runOnly: {
            type: "tag",
            values: [
                "wcag2a",
                "wcag2aa",
                "wcag21a",
                "wcag21aa",
                "wcag22aa",
            ],
        },

        rules: {
            "color-contrast": {
                enabled: false,
            },
        },
    });

    const violations = results.violations.map(
        (violation) => ({
            id: violation.id,
            impact: violation.impact,
            description: violation.description,
            help: violation.help,
            helpUrl: violation.helpUrl,

            nodes: violation.nodes.map((node) => ({
                target: node.target,
                summary: node.failureSummary,
            })),
        })
    );

    expect(violations).toEqual([]);
}