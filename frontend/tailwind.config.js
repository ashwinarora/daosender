/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#050D22",
        disabledButton: "#11244E",
        stageBackground: "#081430",
        textBoxBg: "#0a193a",
        textBorder: "#152655",
        tokenBg: "#0b193a",
        csvIndexBg: "#0d1d41",
        tableHeaderBg: "#081430",
        tableBorder: "#152755",
        chainBg: "#11224b",
        chainIconBg: "#162a57",
        approveInfoBg: "#0b1a3c",
        modaCloseBtnBg: "#11234B",
        modalCloseBtnBorder: "#172B56",
        modalDescription: "#A7AFC2",
        csvBtnBg: "#2860F0",
        closeBtnBg: '#132F71'
      },
      screens: {
        '3xl': '1600px',
        '4xl': '1920px',
        '5xl': '2560px',
      },
      fontSize: {
        'modal-title': '20px',
        'modal-description': '14px',
        'example-data': '12px',
        'vip-desc': '18px',
      },
      lineHeight: {
        'modal-description': '18.2px',
      },
    },
  },
  plugins: [],
  darkMode: "class"
}