const express = require('express');
const router = express.Router();

// Very small sample RSS feed content for local testing
const sampleRss1 = `<?xml version="1.0"?>
<rss version="2.0">
  <channel>
    <title>Mock Feed 1</title>
    <item>
      <title>Mock Job A</title>
      <link>https://example.com/job/a</link>
      <guid>mock-a</guid>
      <description>Great job A</description>
    </item>
    <item>
      <title>Mock Job B</title>
      <link>https://example.com/job/b</link>
      <guid>mock-b</guid>
      <description>Great job B</description>
    </item>
  </channel>
</rss>`;

const sampleRss2 = `<?xml version="1.0"?>
<rss version="2.0">
  <channel>
    <title>Mock Feed 2</title>
    <item>
      <title>Mock Job C</title>
      <link>https://example.com/job/c</link>
      <guid>mock-c</guid>
      <description>Great job C</description>
    </item>
  </channel>
</rss>`;

router.get('/feed1', (req, res) => {
  res.type('application/xml').send(sampleRss1);
});

router.get('/feed2', (req, res) => {
  res.type('application/xml').send(sampleRss2);
});

module.exports = router;
