const responsiveness = {
  item: { name: 'X'.repeat(100), value: '123,45' },
  viewports: [320, 390, 768, 1100, 1101, 1201, 1280, 1440].map(width => ({ width, height: 780 })),
  tutorialViewport: { width: 320, height: 568 }
};

module.exports = { responsiveness };
