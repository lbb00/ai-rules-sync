// ============================================================================
// AUTO-GENERATED FILE — DO NOT EDIT DIRECTLY.
// Source of truth: spec/*.json
// Regenerate with: npm run spec:gen
// Verify with:     npm run spec:check
// ============================================================================
export type ConfigSchemaKind = 'project' | 'user' | 'global' | 'repo';

export interface ConfigValidationResult {
  readonly valid: boolean;
  readonly errors: readonly string[];
}

export const SPEC_CURRENT_CONFIG_VERSION = 1 as const;

export const SPEC_CONFIG_METADATA_KEYS = ["$schema","version","requiresAis","minAisVersion","rootPath","sourceDir","plugins"] as const;

export const SPEC_CONFIG_LINK_MODES = ["auto","symlink","junction","hardlink","copy"] as const;

export const SPEC_CONFIG_SCHEMAS: Readonly<Record<ConfigSchemaKind, Record<string, unknown>>> = {
  "project": {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "title": "ai-rules-sync project configuration (ai-rules-sync.json / ai-rules-sync.local.json)",
    "type": "object",
    "properties": {
      "version": {
        "type": "integer",
        "const": 1,
        "description": "Configuration schema version (currently 1)."
      },
      "minAisVersion": {
        "type": "string",
        "description": "Optional minimum ais version required to consume this config."
      },
      "sourceDir": {
        "type": "object",
        "description": "Repository-level source directory mapping per tool (or \"*\" wildcard) and subtype.",
        "additionalProperties": {
          "type": "object",
          "additionalProperties": {
            "oneOf": [
              {
                "type": "string",
                "description": "Relative source directory path in the rules repository."
              },
              {
                "type": "object",
                "required": [
                  "dir"
                ],
                "properties": {
                  "mode": {
                    "type": "string",
                    "enum": [
                      "file",
                      "directory",
                      "hybrid"
                    ],
                    "description": "Override sync mode for this source mapping."
                  },
                  "dir": {
                    "type": "string",
                    "description": "Relative directory path inside the rules repository."
                  },
                  "sourceFile": {
                    "type": "string",
                    "description": "Explicit source file name for file-mode mapping."
                  },
                  "sourceDir": {
                    "type": "string",
                    "description": "Explicit source subdirectory for directory-mode mapping."
                  }
                },
                "additionalProperties": false
              }
            ]
          }
        }
      },
      "plugins": {
        "type": "array",
        "description": "Optional ESM plugins (project ai-rules-sync.json plugins require --allow-plugins, AIS_ALLOW_PLUGINS=1, or ais plugin trust).",
        "items": {
          "oneOf": [
            {
              "type": "string",
              "description": "Local ESM path, file:// URL, or npm package specifier."
            },
            {
              "type": "object",
              "required": [
                "resolve"
              ],
              "properties": {
                "resolve": {
                  "type": "string",
                  "description": "Local ESM path, file:// URL, or npm package specifier."
                },
                "options": {
                  "type": "object",
                  "description": "Optional plugin configuration object passed to factory/setup()."
                },
                "enabled": {
                  "type": "boolean",
                  "description": "Set false to keep the plugin entry disabled."
                }
              },
              "additionalProperties": false
            }
          ]
        }
      }
    },
    "additionalProperties": {
      "type": "object",
      "description": "Per-tool (or \"*\") subtype dependency map.",
      "additionalProperties": {
        "type": "object",
        "additionalProperties": {
          "oneOf": [
            {
              "type": "string",
              "description": "Git repository URL or local path."
            },
            {
              "type": "object",
              "required": [
                "url"
              ],
              "properties": {
                "url": {
                  "type": "string",
                  "description": "Git repository URL or local path."
                },
                "rule": {
                  "type": "string",
                  "description": "Source entry name in the repository when aliased."
                },
                "targetDir": {
                  "type": "string",
                  "description": "Custom target directory override."
                },
                "linkMode": {
                  "type": "string",
                  "enum": [
                    "auto",
                    "symlink",
                    "junction",
                    "hardlink",
                    "copy"
                  ],
                  "description": "Per-entry cross-platform link strategy override (default: auto)."
                }
              },
              "additionalProperties": false
            }
          ]
        }
      }
    }
  },
  "user": {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "title": "ai-rules-sync user configuration (~/.config/ai-rules-sync/user.json)",
    "type": "object",
    "properties": {
      "version": {
        "type": "integer",
        "const": 1
      },
      "minAisVersion": {
        "type": "string"
      },
      "plugins": {
        "type": "array",
        "description": "Optional ESM plugins (user-level plugins are trusted by default).",
        "items": {
          "oneOf": [
            {
              "type": "string",
              "description": "Local ESM path, file:// URL, or npm package specifier."
            },
            {
              "type": "object",
              "required": [
                "resolve"
              ],
              "properties": {
                "resolve": {
                  "type": "string",
                  "description": "Local ESM path, file:// URL, or npm package specifier."
                },
                "options": {
                  "type": "object",
                  "description": "Optional plugin configuration object passed to factory/setup()."
                },
                "enabled": {
                  "type": "boolean",
                  "description": "Set false to keep the plugin entry disabled."
                }
              },
              "additionalProperties": false
            }
          ]
        }
      }
    },
    "additionalProperties": {
      "type": "object",
      "additionalProperties": {
        "type": "object",
        "additionalProperties": {
          "oneOf": [
            {
              "type": "string",
              "description": "Git repository URL or local path."
            },
            {
              "type": "object",
              "required": [
                "url"
              ],
              "properties": {
                "url": {
                  "type": "string",
                  "description": "Git repository URL or local path."
                },
                "rule": {
                  "type": "string",
                  "description": "Source entry name in the repository when aliased."
                },
                "targetDir": {
                  "type": "string",
                  "description": "Custom target directory override."
                },
                "linkMode": {
                  "type": "string",
                  "enum": [
                    "auto",
                    "symlink",
                    "junction",
                    "hardlink",
                    "copy"
                  ],
                  "description": "Per-entry cross-platform link strategy override (default: auto)."
                }
              },
              "additionalProperties": false
            }
          ]
        }
      }
    }
  },
  "global": {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "title": "ai-rules-sync global CLI configuration (~/.config/ai-rules-sync/config.json)",
    "type": "object",
    "properties": {
      "version": {
        "type": "integer",
        "const": 1
      },
      "currentRepo": {
        "type": "string",
        "description": "Active default rules repository name."
      },
      "repos": {
        "type": "object",
        "additionalProperties": {
          "type": "object",
          "required": [
            "name",
            "url",
            "path"
          ],
          "properties": {
            "name": {
              "type": "string"
            },
            "url": {
              "type": "string"
            },
            "path": {
              "type": "string"
            },
            "sourceDir": {
              "type": "object",
              "additionalProperties": {
                "type": "object",
                "additionalProperties": {
                  "oneOf": [
                    {
                      "type": "string",
                      "description": "Relative source directory path in the rules repository."
                    },
                    {
                      "type": "object",
                      "required": [
                        "dir"
                      ],
                      "properties": {
                        "mode": {
                          "type": "string",
                          "enum": [
                            "file",
                            "directory",
                            "hybrid"
                          ],
                          "description": "Override sync mode for this source mapping."
                        },
                        "dir": {
                          "type": "string",
                          "description": "Relative directory path inside the rules repository."
                        },
                        "sourceFile": {
                          "type": "string",
                          "description": "Explicit source file name for file-mode mapping."
                        },
                        "sourceDir": {
                          "type": "string",
                          "description": "Explicit source subdirectory for directory-mode mapping."
                        }
                      },
                      "additionalProperties": false
                    }
                  ]
                }
              }
            }
          },
          "additionalProperties": false
        }
      },
      "profiles": {
        "type": "object",
        "additionalProperties": {
          "type": "object",
          "required": [
            "tools"
          ],
          "properties": {
            "tools": {
              "type": "array",
              "items": {
                "type": "string"
              },
              "minItems": 1
            }
          },
          "additionalProperties": false
        }
      },
      "completionInstalled": {
        "type": "boolean"
      },
      "userConfigPath": {
        "type": "string"
      }
    },
    "additionalProperties": false
  },
  "repo": {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "title": "ai-rules-sync repository manifest (ai-rules-sync.json inside a rules repo)",
    "type": "object",
    "properties": {
      "version": {
        "type": "integer",
        "const": 1
      },
      "sourceDir": {
        "type": "object",
        "description": "Repository-level source directory mapping per tool (or \"*\" wildcard) and subtype.",
        "additionalProperties": {
          "type": "object",
          "additionalProperties": {
            "oneOf": [
              {
                "type": "string",
                "description": "Relative source directory path in the rules repository."
              },
              {
                "type": "object",
                "required": [
                  "dir"
                ],
                "properties": {
                  "mode": {
                    "type": "string",
                    "enum": [
                      "file",
                      "directory",
                      "hybrid"
                    ],
                    "description": "Override sync mode for this source mapping."
                  },
                  "dir": {
                    "type": "string",
                    "description": "Relative directory path inside the rules repository."
                  },
                  "sourceFile": {
                    "type": "string",
                    "description": "Explicit source file name for file-mode mapping."
                  },
                  "sourceDir": {
                    "type": "string",
                    "description": "Explicit source subdirectory for directory-mode mapping."
                  }
                },
                "additionalProperties": false
              }
            ]
          }
        }
      }
    },
    "additionalProperties": true
  }
};

const VALID_LINK_MODE_SET = new Set<string>(SPEC_CONFIG_LINK_MODES);
const VALID_SOURCE_DIR_MODES = new Set<string>(['file', 'directory', 'hybrid']);
const METADATA_KEY_SET = new Set<string>(SPEC_CONFIG_METADATA_KEYS);

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function validateRuleEntry(value: unknown, pathLabel: string, errors: string[]): void {
  if (typeof value === 'string') {
    if (value.trim().length === 0) errors.push(pathLabel + ': string URL must not be empty');
    return;
  }
  if (!isPlainObject(value)) {
    errors.push(pathLabel + ': expected string or object RuleEntry');
    return;
  }
  const allowed = new Set(['url', 'rule', 'targetDir', 'linkMode']);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) errors.push(pathLabel + '.' + key + ': unexpected property on RuleEntry');
  }
  if (typeof value.url !== 'string' || value.url.trim().length === 0) {
    errors.push(pathLabel + '.url: required non-empty string');
  }
  if (value.rule !== undefined && typeof value.rule !== 'string') {
    errors.push(pathLabel + '.rule: must be a string');
  }
  if (value.targetDir !== undefined && typeof value.targetDir !== 'string') {
    errors.push(pathLabel + '.targetDir: must be a string');
  }
  if (value.linkMode !== undefined && (typeof value.linkMode !== 'string' || !VALID_LINK_MODE_SET.has(value.linkMode))) {
    errors.push(pathLabel + '.linkMode: invalid linkMode ' + JSON.stringify(value.linkMode));
  }
}

function validateSourceDirMap(value: unknown, pathLabel: string, errors: string[]): void {
  if (!isPlainObject(value)) {
    errors.push(pathLabel + ': must be an object');
    return;
  }
  for (const [toolKey, subMap] of Object.entries(value)) {
    if (!isPlainObject(subMap)) {
      errors.push(pathLabel + '.' + toolKey + ': must be an object');
      continue;
    }
    for (const [subKey, entry] of Object.entries(subMap)) {
      const p = pathLabel + '.' + toolKey + '.' + subKey;
      if (typeof entry === 'string') continue;
      if (!isPlainObject(entry)) {
        errors.push(p + ': must be a string or SourceDirValue object');
        continue;
      }
      const allowed = new Set(['mode', 'dir', 'sourceFile', 'sourceDir']);
      for (const k of Object.keys(entry)) {
        if (!allowed.has(k)) errors.push(p + '.' + k + ': unexpected property');
      }
      if (typeof entry.dir !== 'string') errors.push(p + '.dir: required string');
      if (entry.mode !== undefined && (typeof entry.mode !== 'string' || !VALID_SOURCE_DIR_MODES.has(entry.mode))) {
        errors.push(p + '.mode: invalid mode ' + JSON.stringify(entry.mode));
      }
      if (entry.sourceFile !== undefined && typeof entry.sourceFile !== 'string') errors.push(p + '.sourceFile: must be a string');
      if (entry.sourceDir !== undefined && typeof entry.sourceDir !== 'string') errors.push(p + '.sourceDir: must be a string');
    }
  }
}

function validatePlugins(value: unknown, pathLabel: string, errors: string[]): void {
  if (!Array.isArray(value)) {
    errors.push(pathLabel + ': must be an array');
    return;
  }
  for (let i = 0; i < value.length; i++) {
    const item = value[i];
    const p = pathLabel + '[' + i + ']';
    if (typeof item === 'string') {
      if (item.trim().length === 0) errors.push(p + ': plugin specifier must not be empty');
      continue;
    }
    if (!isPlainObject(item)) {
      errors.push(p + ': must be a string or PluginEntry object');
      continue;
    }
    const allowed = new Set(['resolve', 'options', 'enabled']);
    for (const k of Object.keys(item)) {
      if (!allowed.has(k)) errors.push(p + '.' + k + ': unexpected property');
    }
    if (typeof item.resolve !== 'string' || item.resolve.trim().length === 0) {
      errors.push(p + '.resolve: required non-empty string');
    }
    if (item.options !== undefined && !isPlainObject(item.options)) {
      errors.push(p + '.options: must be an object');
    }
    if (item.enabled !== undefined && typeof item.enabled !== 'boolean') {
      errors.push(p + '.enabled: must be a boolean');
    }
  }
}

/**
 * Lightweight zero-dependency structural validator generated from spec/config.schema.json.
 */
export function validateConfigDocument(doc: unknown, kind: ConfigSchemaKind = 'project'): ConfigValidationResult {
  const errors: string[] = [];
  if (!isPlainObject(doc)) {
    return { valid: false, errors: ['root: config document must be a JSON object'] };
  }

  if (doc.version !== undefined) {
    if (typeof doc.version !== 'number' || !Number.isInteger(doc.version) || doc.version !== SPEC_CURRENT_CONFIG_VERSION) {
      errors.push('version: expected integer ' + SPEC_CURRENT_CONFIG_VERSION + ', got ' + JSON.stringify(doc.version));
    }
  }

  if (kind === 'global') {
    const allowed = new Set(['$schema', 'version', 'currentRepo', 'repos', 'profiles', 'completionInstalled', 'userConfigPath']);
    for (const k of Object.keys(doc)) {
      if (!allowed.has(k)) errors.push(k + ': unexpected property in global config');
    }
    if (doc.currentRepo !== undefined && typeof doc.currentRepo !== 'string') errors.push('currentRepo: must be a string');
    if (doc.completionInstalled !== undefined && typeof doc.completionInstalled !== 'boolean') errors.push('completionInstalled: must be a boolean');
    if (doc.userConfigPath !== undefined && typeof doc.userConfigPath !== 'string') errors.push('userConfigPath: must be a string');
    if (doc.repos !== undefined) {
      if (!isPlainObject(doc.repos)) errors.push('repos: must be an object');
      else {
        for (const [repoKey, repoVal] of Object.entries(doc.repos)) {
          if (!isPlainObject(repoVal)) { errors.push('repos.' + repoKey + ': must be an object'); continue; }
          for (const req of ['name', 'url', 'path'] as const) {
            if (typeof repoVal[req] !== 'string') errors.push('repos.' + repoKey + '.' + req + ': required string');
          }
          if (repoVal.sourceDir !== undefined) validateSourceDirMap(repoVal.sourceDir, 'repos.' + repoKey + '.sourceDir', errors);
        }
      }
    }
    if (doc.profiles !== undefined) {
      if (!isPlainObject(doc.profiles)) errors.push('profiles: must be an object');
      else {
        for (const [pKey, pVal] of Object.entries(doc.profiles)) {
          if (!isPlainObject(pVal) || !Array.isArray(pVal.tools) || pVal.tools.length === 0 || !pVal.tools.every(t => typeof t === 'string')) {
            errors.push('profiles.' + pKey + '.tools: required non-empty string array');
          }
        }
      }
    }
    return { valid: errors.length === 0, errors };
  }

  if (doc.$schema !== undefined && typeof doc.$schema !== 'string') errors.push('$schema: must be a string');
  if (doc.requiresAis !== undefined && typeof doc.requiresAis !== 'string') errors.push('requiresAis: must be a string');
  if (doc.rootPath !== undefined && typeof doc.rootPath !== 'string') errors.push('rootPath: must be a string');
  if (doc.minAisVersion !== undefined && typeof doc.minAisVersion !== 'string') errors.push('minAisVersion: must be a string');
  if (doc.sourceDir !== undefined) validateSourceDirMap(doc.sourceDir, 'sourceDir', errors);
  if (doc.plugins !== undefined) validatePlugins(doc.plugins, 'plugins', errors);

  if (kind === 'project' || kind === 'user') {
    for (const [key, val] of Object.entries(doc)) {
      if (METADATA_KEY_SET.has(key)) continue;
      if (!isPlainObject(val)) {
        errors.push(key + ': expected per-tool subtype map object');
        continue;
      }
      for (const [subKey, entriesMap] of Object.entries(val)) {
        if (!isPlainObject(entriesMap)) {
          errors.push(key + '.' + subKey + ': expected entry map object');
          continue;
        }
        for (const [entryName, entryVal] of Object.entries(entriesMap)) {
          validateRuleEntry(entryVal, key + '.' + subKey + '.' + entryName, errors);
        }
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
