'use strict';
const { expect } = require('chai')
const { mkdtempSync, readFileSync, rmSync } = require('fs')
const { tmpdir } = require('os')
const path = require('path')
const { createRSS } = require('../dist/lib/rss.js')

function renderFeed(content, homepageContent = 'Home', fields = {}) {
    const outputLocation = mkdtempSync(path.join(tmpdir(), 'pupate-rss-'))
    const options = { outputLocation, RSSBaseURL: 'https://example.org/', pageURLsBasedOn: 'title' }
    const page = { title: 'Post', datestring: '2022/03/12', content, ...fields }
    const homepage = { title: 'Blog', content: homepageContent }

    try {
        createRSS([page], homepage, options)
        return readFileSync(path.join(outputLocation, 'rss.xml'), 'utf8')
    } finally {
        rmSync(outputLocation, { recursive: true, force: true })
    }
}

describe('RSS descriptions', () => {
    it('closes an unfinished style before the item description ends', () => {
        const content = '<style>\n  body {\n    --special-color: magenta;\n  }'
        expect(renderFeed(content)).to.include(content + '</style></div>]]></description>')
    })

    it('closes markup cut off by the first-line channel summary', () => {
        const feed = renderFeed('Post', '<em>Welcome\nto the blog</em>')
        expect(feed).to.include('<em>Welcome</em></div>]]></description>')
        expect(feed).not.to.include('to the blog')
    })

    it('preserves intentional HTML while removing Pupate embellishments', () => {
        const html = '<style>p { color: red }</style><p><a href="/about">About</a></p>'
        expect(renderFeed('*Intro* ' + html)).to.include('Intro ' + html)
    })

    it('keeps literal CDATA terminators and replacement tokens in the description', () => {
        const feed = renderFeed('<style>/* ]]> $& */</style>')
        expect(feed).to.include('<style>/* ]]]]><![CDATA[> $& */</style>')
    })

    it('keeps markup characters in feed metadata as XML text', () => {
        const feed = renderFeed('Post', 'Home', { title: 'A & B', datestring: '2022/03/08 <- date' })
        expect(feed).to.include('<title>A &amp; B</title>')
        expect(feed).to.include('<link>https://example.org/a-&amp;-b</link>')
        expect(feed).to.include('<pubDate>2022/03/08 &lt;- date</pubDate>')
    })
})
