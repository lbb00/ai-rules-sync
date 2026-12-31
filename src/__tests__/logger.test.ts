import { describe, it, expect, afterEach } from 'vitest';
import fs from 'fs-extra';
import os from 'os';
import path from 'path';
import {
  createDefaultLogger,
  createMemoryLogger,
  createSilentLogger,
  getLogger,
  resetLogger,
  setLogger,
} from '../logger.js';
import { configureRuntime, resetRuntimeForTests } from '../runtime.js';
import { linkEntry, unlinkEntry } from '../sync-engine.js';
import { createBaseAdapter } from '../adapters/base.js';

function createBufferStream() {
  const chunks: string[] = [];
  return {
    chunks,
    text: () => chunks.join(''),
    stream: {
      write(chunk: string) {
        chunks.push(String(chunk));
        return true;
      },
    } as Pick<NodeJS.WriteStream, 'write'>,
  };
}

describe('injectable core logger', () => {
  afterEach(() => {
    resetLogger();
    resetRuntimeForTests();
  });

  it('createSilentLogger drops all messages without throwing', () => {
    const logger = createSilentLogger();
    expect(() => {
      logger.log('a');
      logger.info('b');
      logger.warn('c');
      logger.error('d');
    }).not.toThrow();
  });

  it('createMemoryLogger captures and clears messages with levels', () => {
    const logger = createMemoryLogger();
    logger.log('hello');
    logger.info('details');
    logger.warn('careful');
    logger.error('boom');
    expect(logger.entries).toEqual([
      { level: 'log', message: 'hello' },
      { level: 'info', message: 'details' },
      { level: 'warn', message: 'careful' },
      { level: 'error', message: 'boom' },
    ]);
    logger.clear();
    expect(logger.entries).toEqual([]);
  });

  it('createDefaultLogger keeps stdout 100% pure in --json mode', () => {
    const out = createBufferStream();
    const err = createBufferStream();
    const logger = createDefaultLogger(out.stream, err.stream);

    configureRuntime({ json: true });
    logger.log('should-be-suppressed');
    logger.info('also-suppressed');
    logger.warn('warn-to-stderr');
    logger.error('err-to-stderr');

    expect(out.text()).toBe('');
    expect(err.text()).toContain('warn-to-stderr');
    expect(err.text()).toContain('err-to-stderr');
  });

  it('createDefaultLogger routes log/info/warn to stdout and error to stderr in normal mode', () => {
    const out = createBufferStream();
    const err = createBufferStream();
    const logger = createDefaultLogger(out.stream, err.stream);

    configureRuntime({ json: false });
    logger.log('ok');
    logger.info('info-line');
    logger.warn('warn-line');
    logger.error('err-line');

    expect(out.text()).toContain('ok\n');
    expect(out.text()).toContain('info-line\n');
    expect(out.text()).toContain('warn-line\n');
    expect(err.text()).toContain('err-line\n');
  });

  it('setLogger / getLogger / resetLogger manage active default and per-call override', () => {
    const globalMem = createMemoryLogger();
    const overrideMem = createMemoryLogger();

    setLogger(globalMem);
    getLogger().log('global-msg');
    getLogger(overrideMem).log('override-msg');

    expect(globalMem.entries.map(e => e.message)).toEqual(['global-msg']);
    expect(overrideMem.entries.map(e => e.message)).toEqual(['override-msg']);

    resetLogger();
    expect(getLogger()).not.toBe(globalMem);
  });

  it('sync-engine linkEntry and unlinkEntry route output to injected logger', async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'ais-logger-test-'));
    try {
      const repoDir = path.join(tmp, 'repo');
      const projectDir = path.join(tmp, 'project');
      await fs.ensureDir(path.join(repoDir, '.cursor', 'rules', 'sample'));
      await fs.writeFile(path.join(repoDir, '.cursor', 'rules', 'sample', 'rule.md'), '# hello');
      await fs.ensureDir(projectDir);

      const adapter = createBaseAdapter({
        name: 'cursor-rules',
        tool: 'cursor',
        subtype: 'rules',
        configPath: ['cursor', 'rules'],
        defaultSourceDir: '.cursor/rules',
        targetDir: '.cursor/rules',
        mode: 'directory',
      });
      const mem = createMemoryLogger();

      const res = await linkEntry(adapter, {
        projectPath: projectDir,
        name: 'sample',
        repo: { name: 'test', url: 'file:///test', path: repoDir },
        skipIgnore: true,
        logger: mem,
      });
      expect(res.linked).toBe(true);
      expect(mem.entries.some(e => e.message.includes('Linked "sample"'))).toBe(true);

      mem.clear();
      await unlinkEntry(adapter, projectDir, 'sample', true, mem);
      expect(await fs.pathExists(path.join(projectDir, '.cursor', 'rules', 'sample'))).toBe(false);
    } finally {
      await fs.remove(tmp);
    }
  });
});
