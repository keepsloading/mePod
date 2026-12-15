import { createGlobalStyle } from "styled-components";
import { Screen } from "@/utils/constants";

export const GlobalStyles = createGlobalStyle`
  body {
    height: 100dvh;
    display: grid;
    margin: 0;
    font-family: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Oxygen,
      Ubuntu, Cantarell, Fira Sans, Droid Sans, Helvetica Neue, sans-serif;
    color: black;
    min-height: 550px;
    overflow: auto;

    ${Screen.XS.MediaQuery} {
      min-height: 480px;
    }
  }

  a {
    color: inherit;
    text-decoration: none;
  }

  * {
    box-sizing: border-box;
    scrollbar-width: thin;
    scrollbar-color: #9da3ab #f2f2f4;

    &::-webkit-scrollbar {
      width: 8px;
      height: 8px;
    }

    &::-webkit-scrollbar-track {
      background: #f2f2f4;
      border-left: 1px solid #dcdce0;
    }

    &::-webkit-scrollbar-thumb {
      background: linear-gradient(90deg, #b8bec6 0%, #989fa8 100%);
      border-radius: 9999px;
      border: 1.5px solid #f2f2f4;
    }
  }

  @media (display-mode: standalone) {
    body {
      height: 100vh;
    }
  }

  ${Screen.SM.MediaQuery} {
    body {
      height: 100dvh;
      min-height: 100dvh;
      overflow: hidden;
    }
  }

  @media (prefers-color-scheme: dark) {
    html {
      color-scheme: dark;
    }
    body {
      background: black;
    }
  }
`;
