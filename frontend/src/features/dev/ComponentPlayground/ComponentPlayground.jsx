import { useState } from "react";

import {
    Plus,
    ArrowRight,
    Search,
    Eye,
    Pencil,
    Printer,
    Download,
    Ellipsis,
    Trash2,
} from "lucide-react";

import Button from "../../../components/ui/Button";
import IconButton from "../../../components/ui/IconButton";
import FormControlsPlayground from "./FormControlsPlayground";
import SelectionControlsPlayground from "./SelectionControlsPlayground";
import "./ComponentPlayground.css";

const BUTTON_VARIANTS = [
    "primary",
    "secondary",
    "soft",
    "ghost",
    "danger",
];

const BUTTON_SIZES = ["sm", "md", "lg", "xl"];

const ICON_ACTIONS = [
    { label: "Search", icon: Search },
    { label: "View", icon: Eye },
    { label: "Edit", icon: Pencil },
    { label: "Print", icon: Printer },
    { label: "Download", icon: Download },
    { label: "More actions", icon: Ellipsis },
    { label: "Delete", icon: Trash2, variant: "danger" },
];

function PlaygroundSection({ title, description, children }) {
    return (
        <section className="dh-playground__section">
            <div className="dh-playground__section-header">
                <h2>{title}</h2>

                {description && <p>{description}</p>}
            </div>

            {children}
        </section>
    );
}

function ComponentPlayground() {
    const [clickCount, setClickCount] = useState(0);
    const [submitCount, setSubmitCount] = useState(0);
    const [lastAction, setLastAction] = useState("None");
    const [loading, setLoading] = useState(false);

    function recordAction(action) {
        setClickCount((previous) => previous + 1);
        setLastAction(action);
    }

    function handleSubmit(event) {
        event.preventDefault();

        setSubmitCount((previous) => previous + 1);
        setLastAction("Form submitted");
    }

    function resetCounters() {
        setClickCount(0);
        setSubmitCount(0);
        setLastAction("None");
        setLoading(false);
    }

    return (
        <main className="dh-playground">
            <header className="dh-playground__header">
                <span className="dh-playground__eyebrow">
                    DAETOS HEALTH · DEVELOPMENT
                </span>

                <h1>Component Playground</h1>

                <p>
                    Design system and reusable UI component verification.
                </p>
            </header>

            <div className="dh-playground__sections">
                {/* Button variants */}

                <PlaygroundSection
                    title="Button variants"
                    description="Visual hierarchy and action emphasis."
                >
                    <div className="dh-playground__row">
                        {BUTTON_VARIANTS.map((variant) => (
                            <Button
                                key={variant}
                                variant={variant}
                                onClick={() => recordAction(`${variant} button`)}
                            >
                                {variant}
                            </Button>
                        ))}
                    </div>
                </PlaygroundSection>

                {/* Button sizes */}

                <PlaygroundSection
                    title="Button sizes"
                    description="Consistent control dimensions."
                >
                    <div className="dh-playground__row">
                        {BUTTON_SIZES.map((size) => (
                            <Button
                                key={size}
                                size={size}
                                onClick={() => recordAction(`${size} button`)}
                            >
                                Size {size.toUpperCase()}
                            </Button>
                        ))}
                    </div>
                </PlaygroundSection>

                {/* Interaction states */}

                <PlaygroundSection
                    title="Interaction states"
                    description="Verify normal, disabled and loading behavior."
                >
                    <div className="dh-playground__row">
                        <Button
                            onClick={() => recordAction("Normal button")}
                        >
                            Normal
                        </Button>

                        <Button
                            disabled
                            onClick={() => recordAction("Disabled button")}
                        >
                            Disabled
                        </Button>

                        <Button
                            loading
                            loadingText="Processing..."
                            onClick={() => recordAction("Loading button")}
                        >
                            Process
                        </Button>

                        <Button
                            variant="secondary"
                            disabled
                        >
                            Disabled secondary
                        </Button>

                        <Button
                            variant="danger"
                            loading
                            loadingText="Deactivating..."
                        >
                            Deactivate
                        </Button>
                    </div>
                </PlaygroundSection>

                {/* Dynamic loading */}

                <PlaygroundSection
                    title="Dynamic loading"
                    description="Manually control the pending state."
                >
                    <div className="dh-playground__row">
                        <Button
                            loading={loading}
                            loadingText="Saving..."
                            onClick={() => {
                                recordAction("Save changes");
                                setLoading(true);
                            }}
                        >
                            Save changes
                        </Button>

                        <Button
                            variant="secondary"
                            disabled={!loading}
                            onClick={() => {
                                setLoading(false);
                                setLastAction("Loading completed");
                            }}
                        >
                            Complete loading
                        </Button>
                    </div>
                </PlaygroundSection>

                {/* Button icons */}

                <PlaygroundSection
                    title="Buttons with icons"
                    description="Leading and trailing icon alignment."
                >
                    <div className="dh-playground__row">
                        <Button
                            leftIcon={<Plus />}
                            onClick={() => recordAction("Register patient")}
                        >
                            Register patient
                        </Button>

                        <Button
                            variant="secondary"
                            rightIcon={<ArrowRight />}
                            onClick={() => recordAction("Continue")}
                        >
                            Continue
                        </Button>

                        <Button
                            variant="soft"
                            leftIcon={<Plus />}
                            rightIcon={<ArrowRight />}
                            onClick={() => recordAction("Create and continue")}
                        >
                            Create and continue
                        </Button>
                    </div>
                </PlaygroundSection>

                {/* Full width */}

                <PlaygroundSection
                    title="Full-width button"
                    description="Useful for login forms and mobile layouts."
                >
                    <div className="dh-playground__width-demo">
                        <Button
                            fullWidth
                            onClick={() => recordAction("Full-width button")}
                        >
                            Sign in
                        </Button>
                    </div>
                </PlaygroundSection>

                {/* IconButton variants */}

                <PlaygroundSection
                    title="Icon buttons"
                    description="Compact actions with accessible names."
                >
                    <div className="dh-playground__row">
                        {ICON_ACTIONS.map(
                            ({ label, icon: ActionIcon, variant }) => (
                                <IconButton
                                    key={label}
                                    icon={<ActionIcon />}
                                    label={label}
                                    variant={variant}
                                    onClick={() => recordAction(label)}
                                />
                            )
                        )}
                    </div>
                </PlaygroundSection>

                {/* IconButton sizes and states */}

                <PlaygroundSection
                    title="Icon button sizes and states"
                    description="Verify square dimensions and interaction states."
                >
                    <div className="dh-playground__row">
                        {BUTTON_SIZES.map((size) => (
                            <IconButton
                                key={size}
                                icon={<Search />}
                                label={`Search ${size}`}
                                size={size}
                                variant="secondary"
                                onClick={() => recordAction(`Search ${size}`)}
                            />
                        ))}

                        <IconButton
                            icon={<Pencil />}
                            label="Disabled edit"
                            disabled
                            onClick={() => recordAction("Disabled edit")}
                        />

                        <IconButton
                            icon={<Download />}
                            label="Downloading"
                            loading
                            onClick={() => recordAction("Loading download")}
                        />
                    </div>
                </PlaygroundSection>

                {/* Form behavior */}

                <PlaygroundSection
                    title="Form behavior"
                    description="Verify default button type and explicit submission."
                >
                    <form
                        className="dh-playground__row"
                        onSubmit={handleSubmit}
                    >
                        <Button
                            variant="secondary"
                            onClick={() => recordAction("Non-submit button")}
                        >
                            Non-submit button
                        </Button>

                        <Button type="submit">
                            Submit form
                        </Button>

                        <Button
                            type="submit"
                            loading
                            loadingText="Submitting..."
                        >
                            Submit
                        </Button>
                    </form>
                </PlaygroundSection>

                {/* Fallback behavior */}

                <PlaygroundSection
                    title="Fallback behavior"
                    description="Invalid variants and sizes should use safe defaults."
                >
                    <div className="dh-playground__row">
                        <Button variant="invalid-variant">
                            Invalid variant
                        </Button>

                        <Button size="invalid-size">
                            Invalid size
                        </Button>
                    </div>
                </PlaygroundSection>

                {/* Long text */}

                <PlaygroundSection
                    title="Long content"
                    description="Verify text wrapping without horizontal overflow."
                >
                    <div className="dh-playground__width-demo">
                        <Button fullWidth leftIcon={<Plus />}>
                            Register a new patient and continue to appointment
                            scheduling
                        </Button>
                    </div>
                </PlaygroundSection>
                <FormControlsPlayground
                    Section={PlaygroundSection}
                    onSubmit={handleSubmit}
                />


                <SelectionControlsPlayground
                    Section={PlaygroundSection}
                    onSubmit={handleSubmit}
                />



                {/* Interaction verification */}

                <PlaygroundSection
                    title="Interaction verification"
                    description="Inspect actual component event handling."
                >
                    <div
                        className="dh-playground__metrics"
                        role="status"
                        aria-live="polite"
                        aria-atomic="true"
                    >
                        <div className="dh-playground__metric">
                            <span>Click count</span>
                            <strong>{clickCount}</strong>
                        </div>

                        <div className="dh-playground__metric">
                            <span>Form submissions</span>
                            <strong>{submitCount}</strong>
                        </div>

                        <div className="dh-playground__metric">
                            <span>Last action</span>
                            <strong>{lastAction}</strong>
                        </div>
                    </div>

                    <div className="dh-playground__row">
                        <Button
                            variant="secondary"
                            onClick={resetCounters}
                        >
                            Reset counters
                        </Button>
                    </div>
                </PlaygroundSection>
            </div>

            <footer className="dh-playground__footer">
                Development environment only. No hospital or patient
                records are modified.
            </footer>
        </main>
    );
}

export default ComponentPlayground;