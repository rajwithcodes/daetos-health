
import { createRef } from "react";

import {
    describe,
    expect,
    it,
    vi,
} from "vitest";

import {
    render,
    screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import IconButton from "./index.js";

/* ========================================
   TEST HELPER
   ======================================== */

function renderIconButton(props = {}) {
    return render(
        <IconButton
            label="Search"
            icon={<svg data-testid="action-icon" />}
            {...props}
        />
    );
}

/* ========================================
   RENDERING AND DEFAULT PROPERTIES
   4 tests
   ======================================== */

describe("IconButton — rendering and defaults", () => {
    it("renders a native button element", () => {
        renderIconButton();

        expect(
            screen.getByRole("button").tagName
        ).toBe("BUTTON");
    });

    it("applies both Button and IconButton classes", () => {
        renderIconButton();

        expect(
            screen.getByRole("button")
        ).toHaveClass(
            "dh-button",
            "dh-icon-button"
        );
    });

    it("uses the ghost variant and medium size by default", () => {
        renderIconButton();

        expect(
            screen.getByRole("button")
        ).toHaveClass(
            "dh-button--ghost",
            "dh-button--md"
        );
    });

    it("is enabled by default", () => {
        renderIconButton();

        expect(
            screen.getByRole("button")
        ).toBeEnabled();
    });
});

/* ========================================
   ACCESSIBLE LABEL VALIDATION
   6 tests
   ======================================== */

describe("IconButton — accessible label", () => {
    it("exposes the provided accessible label", () => {
        renderIconButton({
            label: "Edit patient",
        });

        expect(
            screen.getByRole("button", {
                name: "Edit patient",
            })
        ).toBeInTheDocument();
    });

    it("trims surrounding whitespace from the label", () => {
        renderIconButton({
            label: "   Search patients   ",
        });

        expect(
            screen.getByRole("button")
        ).toHaveAttribute(
            "aria-label",
            "Search patients"
        );
    });

    it.each([
        ["missing", undefined],
        ["empty", ""],
        ["whitespace-only", "   "],
        ["non-string", 123],
    ])("rejects a %s accessible label", (_, label) => {
        expect(() => {
            renderIconButton({ label });
        }).toThrow(
            "IconButton requires a non-empty accessible label."
        );
    });
});

/* ========================================
   VARIANTS AND SIZES
   11 tests
   ======================================== */

describe("IconButton — variants and sizes", () => {
    it.each([
        "primary",
        "secondary",
        "soft",
        "ghost",
        "danger",
    ])("supports the %s variant", (variant) => {
        renderIconButton({ variant });

        expect(
            screen.getByRole("button")
        ).toHaveClass(
            `dh-button--${variant}`
        );
    });

    it("falls back to primary for an invalid variant", () => {
        renderIconButton({
            variant: "invalid",
        });

        const button = screen.getByRole("button");

        expect(button).toHaveClass(
            "dh-button--primary"
        );

        expect(button).not.toHaveClass(
            "dh-button--invalid"
        );
    });

    it.each([
        "sm",
        "md",
        "lg",
        "xl",
    ])("supports the %s size", (size) => {
        renderIconButton({ size });

        expect(
            screen.getByRole("button")
        ).toHaveClass(
            `dh-button--${size}`
        );
    });

    it("falls back to medium for an invalid size", () => {
        renderIconButton({
            size: "invalid",
        });

        const button = screen.getByRole("button");

        expect(button).toHaveClass(
            "dh-button--md"
        );

        expect(button).not.toHaveClass(
            "dh-button--invalid"
        );
    });
});

/* ========================================
   ICON RENDERING
   3 tests
   ======================================== */

describe("IconButton — icon rendering", () => {
    it("renders the provided icon", () => {
        renderIconButton();

        expect(
            screen.getByTestId("action-icon")
        ).toBeInTheDocument();
    });

    it("hides the decorative icon from assistive technology", () => {
        renderIconButton();

        const icon = screen.getByTestId(
            "action-icon"
        );

        expect(
            icon.parentElement
        ).toHaveAttribute(
            "aria-hidden",
            "true"
        );
    });

    it("uses the label as its accessible name instead of icon content", () => {
        renderIconButton({
            label: "Search patients",
            icon: (
                <svg>
                    <title>Decorative search icon</title>
                </svg>
            ),
        });

        expect(
            screen.getByRole("button")
        ).toHaveAccessibleName(
            "Search patients"
        );
    });
});

/* ========================================
   CLICK INTERACTIONS
   2 tests
   ======================================== */

describe("IconButton — click interactions", () => {
    it("calls onClick when clicked", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        renderIconButton({ onClick });

        await user.click(
            screen.getByRole("button")
        );

        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("supports repeated clicks when enabled", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        renderIconButton({ onClick });

        const button = screen.getByRole("button");

        await user.click(button);
        await user.click(button);
        await user.click(button);

        expect(onClick).toHaveBeenCalledTimes(3);
    });
});

/* ========================================
   DISABLED BEHAVIOR
   2 tests
   ======================================== */

describe("IconButton — disabled behavior", () => {
    it("disables the native button", () => {
        renderIconButton({
            disabled: true,
        });

        expect(
            screen.getByRole("button")
        ).toBeDisabled();
    });

    it("prevents click events while disabled", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        renderIconButton({
            disabled: true,
            onClick,
        });

        await user.click(
            screen.getByRole("button")
        );

        expect(onClick).not.toHaveBeenCalled();
    });
});

/* ========================================
   LOADING BEHAVIOR
   4 tests
   ======================================== */

describe("IconButton — loading behavior", () => {
    it("disables the button and sets aria-busy while loading", () => {
        renderIconButton({
            loading: true,
        });

        const button = screen.getByRole("button");

        expect(button).toBeDisabled();

        expect(button).toHaveAttribute(
            "aria-busy",
            "true"
        );

        expect(button).toHaveClass(
            "dh-button--loading"
        );
    });

    it("replaces the original icon with a loading spinner", () => {
        const { container } = renderIconButton({
            loading: true,
        });

        expect(
            screen.queryByTestId("action-icon")
        ).not.toBeInTheDocument();

        const spinner = container.querySelector(
            ".dh-button__spinner"
        );

        expect(spinner).toBeInTheDocument();

        expect(spinner).toHaveAttribute(
            "aria-hidden",
            "true"
        );
    });

    it("preserves its accessible name while loading", () => {
        renderIconButton({
            label: "Download report",
            loading: true,
        });

        expect(
            screen.getByRole("button", {
                name: "Download report",
            })
        ).toBeInTheDocument();
    });

    it("blocks clicks while loading and restores interaction afterward", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        const { rerender, container } = render(
            <IconButton
                label="Download"
                icon={<svg data-testid="download-icon" />}
                loading
                onClick={onClick}
            />
        );

        const button = screen.getByRole("button");

        await user.click(button);

        expect(onClick).not.toHaveBeenCalled();

        rerender(
            <IconButton
                label="Download"
                icon={<svg data-testid="download-icon" />}
                loading={false}
                onClick={onClick}
            />
        );

        expect(button).toBeEnabled();

        expect(button).not.toHaveAttribute(
            "aria-busy"
        );

        expect(button).not.toHaveClass(
            "dh-button--loading"
        );

        expect(
            screen.getByTestId("download-icon")
        ).toBeInTheDocument();

        expect(
            container.querySelector(
                ".dh-button__spinner"
            )
        ).not.toBeInTheDocument();

        await user.click(button);

        expect(onClick).toHaveBeenCalledTimes(1);
    });
});

/* ========================================
   KEYBOARD ACCESSIBILITY
   4 tests
   ======================================== */

describe("IconButton — keyboard accessibility", () => {
    it("receives keyboard focus through Tab", async () => {
        const user = userEvent.setup();

        renderIconButton();

        await user.tab();

        expect(
            screen.getByRole("button")
        ).toHaveFocus();
    });

    it("activates through the Enter key", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        renderIconButton({ onClick });

        await user.tab();
        await user.keyboard("{Enter}");

        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("activates through the Space key", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        renderIconButton({ onClick });

        await user.tab();
        await user.keyboard(" ");

        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("skips disabled and loading IconButtons during Tab navigation", async () => {
        const user = userEvent.setup();

        render(
            <>
                <IconButton
                    label="Search"
                    icon={<svg />}
                />

                <IconButton
                    label="Edit"
                    icon={<svg />}
                    disabled
                />

                <IconButton
                    label="Download"
                    icon={<svg />}
                    loading
                />

                <IconButton
                    label="Print"
                    icon={<svg />}
                />
            </>
        );

        await user.tab();

        expect(
            screen.getByRole("button", {
                name: "Search",
            })
        ).toHaveFocus();

        await user.tab();

        expect(
            screen.getByRole("button", {
                name: "Print",
            })
        ).toHaveFocus();
    });
});

/* ========================================
   FORM BEHAVIOR
   2 tests
   ======================================== */

describe("IconButton — form behavior", () => {
    it("does not submit a form by default", async () => {
        const user = userEvent.setup();

        const onSubmit = vi.fn((event) => {
            event.preventDefault();
        });

        render(
            <form onSubmit={onSubmit}>
                <IconButton
                    label="Search"
                    icon={<svg />}
                />
            </form>
        );

        const button = screen.getByRole("button");

        expect(button).toHaveAttribute(
            "type",
            "button"
        );

        await user.click(button);

        expect(onSubmit).not.toHaveBeenCalled();
    });

    it("supports explicit form submission", async () => {
        const user = userEvent.setup();

        const onSubmit = vi.fn((event) => {
            event.preventDefault();
        });

        render(
            <form onSubmit={onSubmit}>
                <IconButton
                    label="Submit form"
                    icon={<svg />}
                    type="submit"
                />
            </form>
        );

        await user.click(
            screen.getByRole("button")
        );

        expect(onSubmit).toHaveBeenCalledTimes(1);
    });
});

/* ========================================
   CUSTOMIZATION AND REF
   4 tests
   ======================================== */

describe("IconButton — customization", () => {
    it("supports custom class names", () => {
        renderIconButton({
            className: "custom-icon-button",
        });

        expect(
            screen.getByRole("button")
        ).toHaveClass(
            "dh-button",
            "dh-icon-button",
            "custom-icon-button"
        );
    });

    it("prevents fullWidth from overriding icon button sizing", () => {
        renderIconButton({
            fullWidth: true,
        });

        expect(
            screen.getByRole("button")
        ).not.toHaveClass(
            "dh-button--full-width"
        );
    });

    it("forwards custom HTML and accessibility attributes", () => {
        renderIconButton({
            id: "patient-search",
            title: "Search patients",
            "data-testid": "search-button",
            "aria-expanded": false,
        });

        const button = screen.getByRole("button");

        expect(button).toHaveAttribute(
            "id",
            "patient-search"
        );

        expect(button).toHaveAttribute(
            "title",
            "Search patients"
        );

        expect(button).toHaveAttribute(
            "data-testid",
            "search-button"
        );

        expect(button).toHaveAttribute(
            "aria-expanded",
            "false"
        );
    });

    it("exposes the native button through ref", () => {
        const ref = createRef();

        renderIconButton({ ref });

        expect(ref.current).toBe(
            screen.getByRole("button")
        );

        ref.current.focus();

        expect(ref.current).toHaveFocus();
    });
});
