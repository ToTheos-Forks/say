import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { UrlInput } from "./UrlInput";
import { describe, it, expect } from "@jest/globals";

describe("UrlInput", () => {
    it("renders an input element with correct type", () => {
        render(<UrlInput />);

        const inputElement = screen.getByRole("textbox");
        (expect(inputElement) as any).toBeInTheDocument();
        (expect(inputElement) as any).toHaveAttribute("type", "url");
    });

    it("applies the correct CSS classes", () => {
        render(<UrlInput />);

        const inputElement = screen.getByRole("textbox");
        (expect(inputElement) as any).toHaveClass("block");
        (expect(inputElement) as any).toHaveClass("w-full");
        (expect(inputElement) as any).toHaveClass("p-2.5");
    });

    it("has the default placeholder text", () => {
        render(<UrlInput />);

        const inputElement = screen.getByRole("textbox");
        (expect(inputElement) as any).toHaveAttribute("placeholder", "www.example.com");
    });

    it("has the required attribute", () => {
        render(<UrlInput />);

        const inputElement = screen.getByRole("textbox");
        (expect(inputElement) as any).toBeRequired();
    });

    it("accepts and applies additional props", () => {
        render(<UrlInput data-testid="test-url-input" defaultValue="https://example.com" />);

        const inputElement = screen.getByTestId("test-url-input");
        (expect(inputElement) as any).toHaveValue("https://example.com");
    });

    it("uses the default className when no custom className is provided", () => {
        render(<UrlInput />);

        const inputElement = screen.getByRole("textbox");
        (expect(inputElement) as any).toHaveClass("block");
        (expect(inputElement) as any).toHaveClass("w-full");
        (expect(inputElement) as any).toHaveClass("p-2.5");
    });

    it("does not allow overriding fixed attributes like placeholder", () => {
        render(<UrlInput placeholder="custom placeholder" />);

        const inputElement = screen.getByRole("textbox");
        (expect(inputElement) as any).toHaveAttribute("placeholder", "www.example.com"); // Should keep default value
    });

    it("maintains the url type when additional props are passed", () => {
        render(<UrlInput defaultValue="https://example.com" />);

        const inputElement = screen.getByRole("textbox");
        (expect(inputElement) as any).toHaveAttribute("type", "url");
        (expect(inputElement) as any).toHaveValue("https://example.com");
    });
});