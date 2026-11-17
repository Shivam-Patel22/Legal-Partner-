const https = require('https');

https.get('https://legal-partner-frontend.vercel.app/auth/login', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('Login Status:', res.statusCode);
    const scripts = [...data.matchAll(/src="([^"]+app\/auth\/login\/page[^"]*)"/g)].map(m => m[1]);
    console.log('Login scripts:', scripts);
    if (scripts.length > 0) {
      https.get('https://legal-partner-frontend.vercel.app' + scripts[0], (sRes) => {
        let sData = '';
        sRes.on('data', chunk => sData += chunk);
        sRes.on('end', () => {
          console.log('Bundle contains role_platform_admin:', sData.includes('role_platform_admin'));
          console.log('Bundle contains i597y574o forwarder:', sData.includes('i597y574o'));
        });
      });
    }
  });
});
