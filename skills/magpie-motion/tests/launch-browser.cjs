const { chromium, firefox, webkit } = require('playwright');

exports.launchMotionBrowser = async () => {
 const browserName = process.env.MOTION_BROWSER || 'chromium';
 const type = new Map([['chromium', chromium], ['firefox', firefox], ['webkit', webkit]]).get(browserName);
 if (!type) throw new Error('MOTION_BROWSER must be chromium, firefox, or webkit');
 const executablePath = browserName === 'chromium'
  ? process.env.CHROMIUM_EXECUTABLE || process.env.CHROMIUM_PATH || undefined
  : undefined;
 const browser = await type.launch({ executablePath });
 console.log(browserName + ' ' + browser.version());
 return browser;
};
