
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

import Button from "./index.js";

/* ========================================
   RENDERING AND DEFAULT PROPERTIES
   5 tests
   ======================================== */

describe("Button — rendering and defaults", () => {
    it("renders a native button element", () => {
        render(<Button>Save changes</Button>);

        expect(
            screen.getByRole("button", {
                name: "Save changes",
            }).tagName
        ).toBe("BUTTON");
    });

    it("renders children correctly", () => {
        render(<Button>Register patient</Button>);

        expect(
            screen.getByText("Register patient")
        ).toBeInTheDocument();
    });

    it("uses the primary variant by default", () => {
        render(<Button>Save</Button>);

        expect(
            screen.getByRole("button")
        ).toHaveClass(
            "dh-button",
            "dh-button--primary"
        );
    });

    it("uses the medium size by default", () => {
        render(<Button>Save</Button>);

        expect(
            screen.getByRole("button")
        ).toHaveClass("dh-button--md");
    });

    it("is enabled by default", () => {
        render(<Button>Save</Button>);

        expect(
            screen.getByRole("button")
        ).toBeEnabled();
    });
});

/* ========================================
   VARIANTS
   6 tests
   ======================================== */

describe("Button — variants", () => {
    it.each([
        "primary",
        "secondary",
        "soft",
        "ghost",
        "danger",
    ])("supports the %s variant", (variant) => {
        render(
            <Button variant={variant}>
                Action
            </Button>
        );

        expect(
            screen.getByRole("button")
        ).toHaveClass(`dh-button--${variant}`);
    });

    it("falls back to primary for an invalid variant", () => {
        render(
            <Button variant="invalid">
                Action
            </Button>
        );

        const button = screen.getByRole("button");

        expect(button).toHaveClass(
            "dh-button--primary"
        );

        expect(button).not.toHaveClass(
            "dh-button--invalid"
        );
    });
});

/* ========================================
   SIZES
   5 tests
   ======================================== */

describe("Button — sizes", () => {
    it.each([
        "sm",
        "md",
        "lg",
        "xl",
    ])("supports the %s size", (size) => {
        render(
            <Button size={size}>
                Action
            </Button>
        );

        expect(
            screen.getByRole("button")
        ).toHaveClass(`dh-button--${size}`);
    });

    it("falls back to medium for an invalid size", () => {
        render(
            <Button size="invalid">
                Action
            </Button>
        );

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
   CLICK INTERACTIONS
   3 tests
   ======================================== */

describe("Button — click interactions", () => {
    it("calls onClick when clicked", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        render(
            <Button onClick={onClick}>
                Save
            </Button>
        );

        await user.click(
            screen.getByRole("button")
        );

        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("supports repeated clicks when enabled", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        render(
            <Button onClick={onClick}>
                Save
            </Button>
        );

        const button = screen.getByRole("button");

        await user.click(button);
        await user.click(button);
        await user.click(button);

        expect(onClick).toHaveBeenCalledTimes(3);
    });

    it("supports a button without an onClick handler", async () => {
        const user = userEvent.setup();

        render(<Button>Action</Button>);

        await user.click(
            screen.getByRole("button")
        );

        expect(
            screen.getByRole("button")
        ).toBeEnabled();
    });
});

/* ========================================
   DISABLED BEHAVIOR
   3 tests
   ======================================== */

describe("Button — disabled behavior", () => {
    it("disables the native button", () => {
        render(
            <Button disabled>
                Save
            </Button>
        );

        expect(
            screen.getByRole("button")
        ).toBeDisabled();
    });

    it("prevents clicks when disabled", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        render(
            <Button disabled onClick={onClick}>
                Save
            </Button>
        );

        await user.click(
            screen.getByRole("button")
        );

        expect(onClick).not.toHaveBeenCalled();
    });

    it("becomes interactive when disabled is removed", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        const { rerender } = render(
            <Button disabled onClick={onClick}>
                Save
            </Button>
        );

        expect(
            screen.getByRole("button")
        ).toBeDisabled();

        rerender(
            <Button disabled={false} onClick={onClick}>
                Save
            </Button>
        );

        const button = screen.getByRole("button");

        expect(button).toBeEnabled();

        await user.click(button);

        expect(onClick).toHaveBeenCalledTimes(1);
    });
});

/* ========================================
   LOADING BEHAVIOR
   6 tests
   ======================================== */

describe("Button — loading behavior", () => {
    it("disables the button while loading", () => {
        render(
            <Button loading>
                Save
            </Button>
        );

        expect(
            screen.getByRole("button")
        ).toBeDisabled();
    });

    it("sets aria-busy while loading", () => {
        render(
            <Button loading>
                Save
            </Button>
        );

        expect(
            screen.getByRole("button")
        ).toHaveAttribute("aria-busy", "true");
    });

    it("renders the loading class and spinner", () => {
        const { container } = render(
            <Button loading>
                Save
            </Button>
        );

        expect(
            screen.getByRole("button")
        ).toHaveClass("dh-button--loading");

        const spinner = container.querySelector(
            ".dh-button__spinner"
        );

        expect(spinner).toBeInTheDocument();

        expect(spinner).toHaveAttribute(
            "aria-hidden",
            "true"
        );

        expect(
            spinner.querySelector("svg")
        ).toBeInTheDocument();
    });

    it("renders loadingText when provided", () => {
        render(
            <Button
                loading
                loadingText="Saving..."
            >
                Save changes
            </Button>
        );

        expect(
            screen.getByRole("button", {
                name: "Saving...",
            })
        ).toBeInTheDocument();

        expect(
            screen.queryByText("Save changes")
        ).not.toBeInTheDocument();
    });

    it("preserves children when loadingText is absent", () => {
        render(
            <Button loading>
                Save changes
            </Button>
        );

        expect(
            screen.getByRole("button", {
                name: "Save changes",
            })
        ).toBeInTheDocument();
    });

    it("blocks clicks during loading and restores interaction afterward", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        const { rerender, container } = render(
            <Button loading onClick={onClick}>
                Save
            </Button>
        );

        const button = screen.getByRole("button");

        await user.click(button);

        expect(onClick).not.toHaveBeenCalled();

        rerender(
            <Button loading={false} onClick={onClick}>
                Save
            </Button>
        );

        expect(button).toBeEnabled();

        expect(button).not.toHaveAttribute(
            "aria-busy"
        );

        expect(button).not.toHaveClass(
            "dh-button--loading"
        );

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
   ICON RENDERING
   4 tests
   ======================================== */

describe("Button — icon rendering", () => {
    it("renders a left icon", () => {
        render(
            <Button
                leftIcon={<svg data-testid="left-icon" />}
            >
                Register
            </Button>
        );

        const icon = screen.getByTestId("left-icon");

        expect(icon).toBeInTheDocument();

        expect(icon.parentElement).toHaveAttribute(
            "aria-hidden",
            "true"
        );
    });

    it("renders a right icon", () => {
        render(
            <Button
                rightIcon={<svg data-testid="right-icon" />}
            >
                Continue
            </Button>
        );

        const icon = screen.getByTestId("right-icon");

        expect(icon).toBeInTheDocument();

        expect(icon.parentElement).toHaveAttribute(
            "aria-hidden",
            "true"
        );
    });

    it("supports both icons without changing the accessible name", () => {
        render(
            <Button
                leftIcon={<svg data-testid="left-icon" />}
                rightIcon={<svg data-testid="right-icon" />}
            >
                Continue
            </Button>
        );

        expect(
            screen.getByTestId("left-icon")
        ).toBeInTheDocument();

        expect(
            screen.getByTestId("right-icon")
        ).toBeInTheDocument();

        expect(
            screen.getByRole("button", {
                name: "Continue",
            })
        ).toBeInTheDocument();
    });

    it("replaces normal icons with a spinner while loading", () => {
        const { container } = render(
            <Button
                loading
                leftIcon={<svg data-testid="left-icon" />}
                rightIcon={<svg data-testid="right-icon" />}
            >
                Save
            </Button>
        );

        expect(
            screen.queryByTestId("left-icon")
        ).not.toBeInTheDocument();

        expect(
            screen.queryByTestId("right-icon")
        ).not.toBeInTheDocument();

        expect(
            container.querySelector(
                ".dh-button__spinner"
            )
        ).toBeInTheDocument();
    });
});

/* ========================================
   FORM SUBMISSION
   4 tests
   ======================================== */

describe("Button — form submission", () => {
    it("uses type button by default and does not submit forms", async () => {
        const user = userEvent.setup();

        const onSubmit = vi.fn((event) => {
            event.preventDefault();
        });

        render(
            <form onSubmit={onSubmit}>
                <Button>Action</Button>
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

    it("submits a form when type is submit", async () => {
        const user = userEvent.setup();

        const onSubmit = vi.fn((event) => {
            event.preventDefault();
        });

        render(
            <form onSubmit={onSubmit}>
                <Button type="submit">
                    Submit
                </Button>
            </form>
        );

        await user.click(
            screen.getByRole("button")
        );

        expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it("prevents form submission while loading", async () => {
        const user = userEvent.setup();

        const onSubmit = vi.fn((event) => {
            event.preventDefault();
        });

        render(
            <form onSubmit={onSubmit}>
                <Button type="submit" loading>
                    Submit
                </Button>
            </form>
        );

        await user.click(
            screen.getByRole("button")
        );

        expect(onSubmit).not.toHaveBeenCalled();
    });

    it("prevents form submission when disabled", async () => {
        const user = userEvent.setup();

        const onSubmit = vi.fn((event) => {
            event.preventDefault();
        });

        render(
            <form onSubmit={onSubmit}>
                <Button type="submit" disabled>
                    Submit
                </Button>
            </form>
        );

        await user.click(
            screen.getByRole("button")
        );

        expect(onSubmit).not.toHaveBeenCalled();
    });
});

/* ========================================
   KEYBOARD ACCESSIBILITY
   4 tests
   ======================================== */

describe("Button — keyboard accessibility", () => {
    it("receives keyboard focus through Tab", async () => {
        const user = userEvent.setup();

        render(<Button>Continue</Button>);

        await user.tab();

        expect(
            screen.getByRole("button")
        ).toHaveFocus();
    });

    it("activates through the Enter key", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        render(
            <Button onClick={onClick}>
                Continue
            </Button>
        );

        await user.tab();
        await user.keyboard("{Enter}");

        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("activates through the Space key", async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();

        render(
            <Button onClick={onClick}>
                Continue
            </Button>
        );

        await user.tab();
        await user.keyboard(" ");

        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("skips disabled and loading buttons during Tab navigation", async () => {
        const user = userEvent.setup();

        render(
            <>
                <Button>First</Button>

                <Button disabled>
                    Disabled
                </Button>

                <Button loading>
                    Loading
                </Button>

                <Button>Last</Button>
            </>
        );

        await user.tab();

        expect(
            screen.getByRole("button", {
                name: "First",
            })
        ).toHaveFocus();

        await user.tab();

        expect(
            screen.getByRole("button", {
                name: "Last",
            })
        ).toHaveFocus();
    });
});

/* ========================================
   CUSTOM ATTRIBUTES AND REF
   4 tests
   ======================================== */

describe("Button — customization", () => {
    it("supports custom class names", () => {
        render(
            <Button className="custom-button">
                Save
            </Button>
        );

        expect(
            screen.getByRole("button")
        ).toHaveClass(
            "dh-button",
            "custom-button"
        );
    });

    it("supports the fullWidth property", () => {
        render(
            <Button fullWidth>
                Sign in
            </Button>
        );

        expect(
            screen.getByRole("button")
        ).toHaveClass(
            "dh-button--full-width"
        );
    });

    it("forwards custom HTML and accessibility attributes", () => {
        render(
            <Button
                id="patient-save"
                name="patientAction"
                value="save"
                data-testid="patient-button"
                aria-label="Save patient record"
            >
                Save
            </Button>
        );

        const button = screen.getByRole("button", {
            name: "Save patient record",
        });

        expect(button).toHaveAttribute(
            "id",
            "patient-save"
        );

        expect(button).toHaveAttribute(
            "name",
            "patientAction"
        );

        expect(button).toHaveAttribute(
            "value",
            "save"
        );

        expect(button).toHaveAttribute(
            "data-testid",
            "patient-button"
        );
    });

    it("exposes the native button through ref", () => {
        const ref = createRef();

        render(
            <Button ref={ref}>
                Save
            </Button>
        );

        expect(ref.current).toBe(
            screen.getByRole("button")
        );

        ref.current.focus();

        expect(ref.current).toHaveFocus();
    });
});
