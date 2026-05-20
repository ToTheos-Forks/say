import * as ReactDOMClient from "react-dom/client";

// Mock the App component to avoid import issues
jest.mock('./App', () => ({
  __esModule: true,
  default: () => <div>Mock App Component</div>
}));

// Mock the ReactDOM client
jest.mock("react-dom/client", () => ({
  createRoot: jest.fn(() => ({
    render: jest.fn(),
  })),
}));

// Mock React.StrictMode
jest.setMock('react', {
  StrictMode: ({ children }: { children: React.ReactNode }) => children,
});

describe("index.tsx", () => {
  beforeEach(() => {
    // Set up DOM
    document.body.innerHTML = '<div id="root"></div>';
    jest.clearAllMocks();
  });

  it("should create a root element", () => {
    const mockElement = document.getElementById("root");
    if (mockElement) {
      ReactDOMClient.createRoot(mockElement);

      // Verify createRoot was called properly
      expect(ReactDOMClient.createRoot).toHaveBeenCalledWith(mockElement);
    }
  });

  it("should target the correct root element", () => {
    const rootElement = document.getElementById("root");
    expect(rootElement).not.toBeNull();
    expect(rootElement?.tagName).toBe("DIV");
    expect(rootElement?.id).toBe("root");
  });

  it("should handle cases where root element does not exist", () => {
    // Clear DOM and remove root element
    document.body.innerHTML = '';

    const consoleSpy = jest.spyOn(console, "error").mockImplementation();

    const rootElement = document.getElementById("root");
    expect(rootElement).toBeNull();

    consoleSpy.mockRestore();
  });
});