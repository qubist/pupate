'use strict'
const { expect } = require('chai')
const { spawnSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

const cli = path.resolve(__dirname, '../dist/bin/index.js')

function run(cwd, ...args) {
  return spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' })
}

function makeSite(root) {
  const entries = path.join(root, 'larva', 'entries')
  fs.mkdirSync(entries, { recursive: true })
  fs.writeFileSync(path.join(root, 'options.txt'), 'outputLocationIs ./public/')
  fs.writeFileSync(path.join(root, 'larva', 'homepage.txt'), 'Blog\n\n\nWelcome')
  fs.writeFileSync(path.join(entries, 'options.txt'), 'My post\n2022/02/07\n\nHello')
  return entries
}

describe('building from a subdirectory', () => {
  let site

  beforeEach(() => {
    site = fs.mkdtempSync(path.join(os.tmpdir(), 'pupate-'))
  })

  afterEach(() => {
    fs.rmSync(site, { recursive: true, force: true })
  })

  it('runs the default command from larva/entries with site-relative paths', () => {
    const entries = makeSite(site)
    const result = run(entries)
    expect(result.status, result.stdout + result.stderr).to.equal(0)
    const page = path.join(site, 'public', 'options', 'index.html')
    expect(fs.readFileSync(page, 'utf8')).to.include('My post')
    expect(fs.existsSync(path.join(entries, 'public'))).to.be.false
  })

  it('builds only the nearest site with eclose', () => {
    makeSite(site)
    const nested = path.join(site, 'second blog')
    makeSite(nested)
    const result = run(path.join(nested, 'larva'), 'eclose')
    expect(result.status, result.stdout + result.stderr).to.equal(0)
    expect(fs.existsSync(path.join(nested, 'public', 'index.html'))).to.be.true
    expect(fs.existsSync(path.join(site, 'public'))).to.be.false
  })

  it('fails at an incomplete nested site instead of rebuilding its parent', () => {
    makeSite(site)
    const nested = path.join(site, 'unfinished', 'larva')
    fs.mkdirSync(nested, { recursive: true })
    const result = run(nested)
    expect(result.status).to.equal(1)
    expect(result.stdout + result.stderr).to.include('Not a Pupate-shaped directory')
    expect(fs.existsSync(path.join(site, 'public'))).to.be.false
  })

  it('keeps check and spawn local to the requested directory', () => {
    makeSite(site)
    const folder = path.join(site, 'new site')
    fs.mkdirSync(folder)
    expect(run(folder, 'check').status).to.equal(1)
    expect(run(folder, 'spawn').status).to.equal(0)
    expect(run(folder, 'check').status).to.equal(0)
    expect(fs.existsSync(path.join(folder, 'options.txt'))).to.be.true
  })
})
