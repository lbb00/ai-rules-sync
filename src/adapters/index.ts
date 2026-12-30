import { SyncAdapter, AdapterRegistry } from './types.js';
import { agentsMdAdapter } from './agents-md.js';
import { aiderMdAdapter } from './aider-md.js';
import { aiderSkillsAdapter } from './aider-skills.js';
import { ampSkillsAdapter } from './amp-skills.js';
import { antigravityRulesAdapter } from './antigravity-cli-rules.js';
import { antigravitySkillsAdapter } from './antigravity-cli-skills.js';
import { antigravityWorkflowsAdapter } from './antigravity-cli-workflows.js';
import { augmentAgentsAdapter } from './augment-agents.js';
import { augmentCommandsAdapter } from './augment-commands.js';
import { augmentRulesAdapter } from './augment-rules.js';
import { augmentSkillsAdapter } from './augment-skills.js';
import { claudeAgentsAdapter } from './claude-agents.js';
import { claudeMdAdapter } from './claude-md.js';
import { claudeRulesAdapter } from './claude-rules.js';
import { claudeSkillsAdapter } from './claude-skills.js';
import { clineAgentsAdapter } from './cline-agents.js';
import { clineCommandsAdapter } from './cline-commands.js';
import { clineRulesAdapter } from './cline-rules.js';
import { clineSkillsAdapter } from './cline-skills.js';
import { codebuddyAgentsAdapter } from './codebuddy-agents.js';
import { codebuddyCommandsAdapter } from './codebuddy-commands.js';
import { codebuddyMdAdapter } from './codebuddy-md.js';
import { codebuddyRulesAdapter } from './codebuddy-rules.js';
import { codebuddySkillsAdapter } from './codebuddy-skills.js';
import { codebuddyWorkflowsAdapter } from './codebuddy-workflows.js';
import { codexAgentsAdapter } from './codex-agents.js';
import { codexMdAdapter } from './codex-md.js';
import { codexRulesAdapter } from './codex-rules.js';
import { codexSkillsAdapter } from './codex-skills.js';
import { continueAgentsAdapter } from './continue-agents.js';
import { continuePromptsAdapter } from './continue-prompts.js';
import { continueRulesAdapter } from './continue-rules.js';
import { continueSkillsAdapter } from './continue-skills.js';
import { copilotAgentsAdapter } from './copilot-agents.js';
import { copilotInstructionsAdapter } from './copilot-instructions.js';
import { copilotPromptsAdapter } from './copilot-prompts.js';
import { copilotSkillsAdapter } from './copilot-skills.js';
import { crushSkillsAdapter } from './crush-skills.js';
import { cursorAgentsAdapter } from './cursor-agents.js';
import { cursorCommandsAdapter } from './cursor-commands.js';
import { cursorRulesAdapter } from './cursor-rules.js';
import { cursorSkillsAdapter } from './cursor-skills.js';
import { deepagentsAgentsAdapter } from './deepagents-agents.js';
import { deepagentsSkillsAdapter } from './deepagents-skills.js';
import { deepseekMdAdapter } from './deepseek-md.js';
import { deepseekSkillsAdapter } from './deepseek-skills.js';
import { factorydroidAgentsAdapter } from './factorydroid-agents.js';
import { factorydroidCommandsAdapter } from './factorydroid-commands.js';
import { factorydroidSkillsAdapter } from './factorydroid-skills.js';
import { geminiAgentsAdapter } from './gemini-agents.js';
import { geminiCommandsAdapter } from './gemini-commands.js';
import { geminiMdAdapter } from './gemini-md.js';
import { geminiSkillsAdapter } from './gemini-skills.js';
import { gooseSkillsAdapter } from './goose-skills.js';
import { hermesSkillsAdapter } from './hermes-skills.js';
import { junieAgentsAdapter } from './junie-agents.js';
import { junieCommandsAdapter } from './junie-commands.js';
import { junieRulesAdapter } from './junie-rules.js';
import { junieSkillsAdapter } from './junie-skills.js';
import { kiloAgentsAdapter } from './kilo-agents.js';
import { kiloCommandsAdapter } from './kilo-commands.js';
import { kiloSkillsAdapter } from './kilo-skills.js';
import { kimiAgentsAdapter } from './kimi-agents.js';
import { kimiSkillsAdapter } from './kimi-skills.js';
import { kiroAgentsAdapter } from './kiro-agents.js';
import { kiroRulesAdapter } from './kiro-rules.js';
import { kiroSkillsAdapter } from './kiro-skills.js';
import { mistralVibeAgentsAdapter } from './mistral-vibe-agents.js';
import { mistralVibePromptsAdapter } from './mistral-vibe-prompts.js';
import { mistralVibeSkillsAdapter } from './mistral-vibe-skills.js';
import { openclawSkillsAdapter } from './openclaw-skills.js';
import { opencodeAgentsAdapter } from './opencode-agents.js';
import { opencodeCommandsAdapter } from './opencode-commands.js';
import { opencodeMdAdapter } from './opencode-md.js';
import { opencodeRulesAdapter } from './opencode-rules.js';
import { opencodeSkillsAdapter } from './opencode-skills.js';
import { opencodeToolsAdapter } from './opencode-tools.js';
import { openhandsSkillsAdapter } from './openhands-skills.js';
import { piPromptsAdapter } from './pi-prompts.js';
import { piSkillsAdapter } from './pi-skills.js';
import { qoderSkillsAdapter } from './qoder-skills.js';
import { qwenAgentsAdapter } from './qwen-agents.js';
import { qwenCommandsAdapter } from './qwen-commands.js';
import { qwenRulesAdapter } from './qwen-rules.js';
import { qwenSkillsAdapter } from './qwen-skills.js';
import { rooCommandsAdapter } from './roo-commands.js';
import { rooRulesAdapter } from './roo-rules.js';
import { rooSkillsAdapter } from './roo-skills.js';
import { traeAgentsAdapter } from './trae-agents.js';
import { traeCommandsAdapter } from './trae-commands.js';
import { traeRulesAdapter } from './trae-rules.js';
import { traeSkillsAdapter } from './trae-skills.js';
import { traeCnSkillsAdapter } from './trae-cn-skills.js';
import { warpSkillsAdapter } from './warp-skills.js';
import { windsurfCommandsAdapter } from './windsurf-commands.js';
import { windsurfRulesAdapter } from './windsurf-rules.js';
import { windsurfSkillsAdapter } from './windsurf-skills.js';
import { workbuddySkillsAdapter } from './workbuddy-skills.js';
import { zedSkillsAdapter } from './zed-skills.js';

// Re-export types and utilities
export * from './types.js';
export { stripCopilotSuffix, hasCopilotSuffix } from './copilot-instructions.js';
export { createBaseAdapter } from './base.js';

/**
 * Default adapter registry with all built-in adapters (strictly A-Z by tool and subtype)
 */
class DefaultAdapterRegistry implements AdapterRegistry {
    private adapters: Map<string, SyncAdapter> = new Map();
    private toolMap: Map<string, SyncAdapter[]> = new Map();

    constructor() {
        // Register built-in adapters in strict alphabetical order (A-Z)
        this.register(agentsMdAdapter);
        this.register(aiderMdAdapter);
        this.register(aiderSkillsAdapter);
        this.register(ampSkillsAdapter);
        this.register(antigravityRulesAdapter);
        this.register(antigravitySkillsAdapter);
        this.register(antigravityWorkflowsAdapter);
        this.register(augmentAgentsAdapter);
        this.register(augmentCommandsAdapter);
        this.register(augmentRulesAdapter);
        this.register(augmentSkillsAdapter);
        this.register(claudeAgentsAdapter);
        this.register(claudeMdAdapter);
        this.register(claudeRulesAdapter);
        this.register(claudeSkillsAdapter);
        this.register(clineAgentsAdapter);
        this.register(clineCommandsAdapter);
        this.register(clineRulesAdapter);
        this.register(clineSkillsAdapter);
        this.register(codebuddyAgentsAdapter);
        this.register(codebuddyCommandsAdapter);
        this.register(codebuddyMdAdapter);
        this.register(codebuddyRulesAdapter);
        this.register(codebuddySkillsAdapter);
        this.register(codebuddyWorkflowsAdapter);
        this.register(codexAgentsAdapter);
        this.register(codexMdAdapter);
        this.register(codexRulesAdapter);
        this.register(codexSkillsAdapter);
        this.register(continueAgentsAdapter);
        this.register(continuePromptsAdapter);
        this.register(continueRulesAdapter);
        this.register(continueSkillsAdapter);
        this.register(copilotAgentsAdapter);
        this.register(copilotInstructionsAdapter);
        this.register(copilotPromptsAdapter);
        this.register(copilotSkillsAdapter);
        this.register(crushSkillsAdapter);
        this.register(cursorAgentsAdapter);
        this.register(cursorCommandsAdapter);
        this.register(cursorRulesAdapter);
        this.register(cursorSkillsAdapter);
        this.register(deepagentsAgentsAdapter);
        this.register(deepagentsSkillsAdapter);
        this.register(deepseekMdAdapter);
        this.register(deepseekSkillsAdapter);
        this.register(factorydroidAgentsAdapter);
        this.register(factorydroidCommandsAdapter);
        this.register(factorydroidSkillsAdapter);
        this.register(geminiAgentsAdapter);
        this.register(geminiCommandsAdapter);
        this.register(geminiMdAdapter);
        this.register(geminiSkillsAdapter);
        this.register(gooseSkillsAdapter);
        this.register(hermesSkillsAdapter);
        this.register(junieAgentsAdapter);
        this.register(junieCommandsAdapter);
        this.register(junieRulesAdapter);
        this.register(junieSkillsAdapter);
        this.register(kiloAgentsAdapter);
        this.register(kiloCommandsAdapter);
        this.register(kiloSkillsAdapter);
        this.register(kimiAgentsAdapter);
        this.register(kimiSkillsAdapter);
        this.register(kiroAgentsAdapter);
        this.register(kiroRulesAdapter);
        this.register(kiroSkillsAdapter);
        this.register(mistralVibeAgentsAdapter);
        this.register(mistralVibePromptsAdapter);
        this.register(mistralVibeSkillsAdapter);
        this.register(openclawSkillsAdapter);
        this.register(opencodeAgentsAdapter);
        this.register(opencodeCommandsAdapter);
        this.register(opencodeMdAdapter);
        this.register(opencodeRulesAdapter);
        this.register(opencodeSkillsAdapter);
        this.register(opencodeToolsAdapter);
        this.register(openhandsSkillsAdapter);
        this.register(piPromptsAdapter);
        this.register(piSkillsAdapter);
        this.register(qoderSkillsAdapter);
        this.register(qwenAgentsAdapter);
        this.register(qwenCommandsAdapter);
        this.register(qwenRulesAdapter);
        this.register(qwenSkillsAdapter);
        this.register(rooCommandsAdapter);
        this.register(rooRulesAdapter);
        this.register(rooSkillsAdapter);
        this.register(traeAgentsAdapter);
        this.register(traeCommandsAdapter);
        this.register(traeRulesAdapter);
        this.register(traeSkillsAdapter);
        this.register(traeCnSkillsAdapter);
        this.register(warpSkillsAdapter);
        this.register(windsurfCommandsAdapter);
        this.register(windsurfRulesAdapter);
        this.register(windsurfSkillsAdapter);
        this.register(workbuddySkillsAdapter);
        this.register(zedSkillsAdapter);
    }

    register(adapter: SyncAdapter): void {
        this.adapters.set(adapter.name, adapter);

        const toolAdapters = this.toolMap.get(adapter.tool) || [];
        toolAdapters.push(adapter);
        this.toolMap.set(adapter.tool, toolAdapters);
    }

    get(tool: string, subtype: string): SyncAdapter | undefined {
        return this.adapters.get(`${tool}-${subtype}`);
    }

    getByName(name: string): SyncAdapter | undefined {
        return this.adapters.get(name);
    }

    getForTool(tool: string): SyncAdapter[] {
        return this.toolMap.get(tool) || [];
    }

    getDefaultForTool(tool: string): SyncAdapter | undefined {
        const toolAdapters = this.toolMap.get(tool);
        return toolAdapters?.[0];
    }

    all(): SyncAdapter[] {
        return Array.from(this.adapters.values());
    }
}

/**
 * Global adapter registry instance
 */
export const adapterRegistry = new DefaultAdapterRegistry();

/**
 * Get an adapter by tool and subtype
 */
export function getAdapter(tool: string, subtype: string): SyncAdapter {
    const adapter = adapterRegistry.get(tool, subtype);
    if (!adapter) {
        throw new Error(`No adapter found for ${tool}/${subtype}`);
    }
    return adapter;
}

/**
 * Get the default adapter for a tool
 */
export function getDefaultAdapter(tool: string): SyncAdapter {
    const adapter = adapterRegistry.getDefaultForTool(tool);
    if (!adapter) {
        throw new Error(`No adapters found for tool "${tool}"`);
    }
    return adapter;
}

/**
 * Get all adapters for a tool
 */
export function getToolAdapters(tool: string): SyncAdapter[] {
    return adapterRegistry.getForTool(tool);
}
