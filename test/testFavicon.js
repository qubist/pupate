'use strict'
const { expect } = require('chai')
const { execFileSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

describe('optional favicon', () => {
  const cli = path.resolve(__dirname, '../dist/bin/index.js')
  let site

  beforeEach(() => {
    site = fs.mkdtempSync(path.join(os.tmpdir(), 'pupate-favicon-'))
    execFileSync(process.execPath, [cli, 'spawn'], { cwd: site })
  })

  afterEach(() => {
    fs.rmSync(site, { recursive: true, force: true })
  })

  it('copies the icon unchanged to the configured output directory', () => {
    const icon = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    fs.writeFileSync(path.join(site, 'larva/favicon.png'), icon)
    fs.writeFileSync(path.join(site, 'options.txt'), 'outputLocationIs ./public')
    const log = execFileSync(process.execPath, [cli, 'eclose'], { cwd: site, encoding: 'utf8' })
    expect(fs.readFileSync(path.join(site, 'public/favicon.png'))).to.deep.equal(icon)
    expect(log).to.include('Wrote 4 files')
  })

  it('still builds a site without an icon', () => {
    const log = execFileSync(process.execPath, [cli, 'eclose'], { cwd: site, encoding: 'utf8' })
    expect(fs.existsSync(path.join(site, 'imago/favicon.png'))).to.be.false
    expect(log).to.include('Wrote 3 files')
  })
})
