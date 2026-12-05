/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,tsx}'],
  // The app themes itself (ThemeProvider); 'media' makes NativeWind throw on web when <head> changes.
  darkMode: 'class',

  presets: [require('nativewind/preset')],
  theme: {
    extend: {},
  },
  plugins: [],
};
