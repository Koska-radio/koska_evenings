// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import "@testing-library/jest-dom";

// react-router 7 uses TextEncoder/TextDecoder, which the jsdom bundled with
// CRA 5 (Jest 27) doesn't provide. This file runs before every test file, so
// the polyfill is in place before any test imports react-router.
const { TextEncoder, TextDecoder } = require("util");
Object.assign(global, { TextEncoder, TextDecoder });
