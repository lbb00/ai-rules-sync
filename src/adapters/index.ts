import { SyncAdapter, AdapterRegistry } from './types.js';
import { adalSkillsAdapter } from './adal-skills.js';
import { agentsMdAdapter } from './agents-md.js';
import { aiassistantRulesAdapter } from './aiassistant-rules.js';
import { aiassistantSkillsAdapter } from './aiassistant-skills.js';
import { aiderMdAdapter } from './aider-md.js';
import { aiderDeskAgentsAdapter } from './aider-desk-agents.js';
import { aiderDeskCommandsAdapter } from './aider-desk-commands.js';
import { aiderDeskRulesAdapter } from './aider-desk-rules.js';
import { aiderDeskSkillsAdapter } from './aider-desk-skills.js';
import { ampMdAdapter } from './amp-md.js';
import { ampSkillsAdapter } from './amp-skills.js';
import { androidStudioSkillsAdapter } from './android-studio-skills.js';
import { antigravityAgentsAdapter } from './antigravity-cli-agents.js';
import { antigravityRulesAdapter } from './antigravity-cli-rules.js';
import { antigravitySkillsAdapter } from './antigravity-cli-skills.js';
import { antigravityWorkflowsAdapter } from './antigravity-cli-workflows.js';
import { augmentAgentsAdapter } from './augment-agents.js';
import { augmentCommandsAdapter } from './augment-commands.js';
import { augmentRulesAdapter } from './augment-rules.js';
import { augmentSkillsAdapter } from './augment-skills.js';
import { autohandCodeSkillsAdapter } from './autohand-code-skills.js';
import { bbMdAdapter } from './bb-md.js';
import { bbSkillsAdapter } from './bb-skills.js';
import { bobCommandsAdapter } from './bob-commands.js';
import { bobRulesAdapter } from './bob-rules.js';
import { bobSkillsAdapter } from './bob-skills.js';
import { claudeAgentsAdapter } from './claude-agents.js';
import { claudeCommandsAdapter } from './claude-commands.js';
import { claudeMdAdapter } from './claude-md.js';
import { claudeRulesAdapter } from './claude-rules.js';
import { claudeSkillsAdapter } from './claude-skills.js';
import { claudeWorkflowsAdapter } from './claude-workflows.js';
import { clineAgentsAdapter } from './cline-agents.js';
import { clineCommandsAdapter } from './cline-commands.js';
import { clineRulesAdapter } from './cline-rules.js';
import { clineSkillsAdapter } from './cline-skills.js';
import { codeartsAgentSkillsAdapter } from './codearts-agent-skills.js';
import { codebuddyAgentsAdapter } from './codebuddy-agents.js';
import { codebuddyCommandsAdapter } from './codebuddy-commands.js';
import { codebuddyMdAdapter } from './codebuddy-md.js';
import { codebuddyRulesAdapter } from './codebuddy-rules.js';
import { codebuddySkillsAdapter } from './codebuddy-skills.js';
import { codebuddyWorkflowsAdapter } from './codebuddy-workflows.js';
import { codebuffMdAdapter } from './codebuff-md.js';
import { codewhaleAgentsAdapter } from './codewhale-agents.js';
import { codewhaleCommandsAdapter } from './codewhale-commands.js';
import { codewhaleMdAdapter } from './codewhale-md.js';
import { codewhaleSkillsAdapter } from './codewhale-skills.js';
import { codexAgentsAdapter } from './codex-agents.js';
import { codexMdAdapter } from './codex-md.js';
import { codexPromptsAdapter } from './codex-prompts.js';
import { codexRulesAdapter } from './codex-rules.js';
import { codexSkillsAdapter } from './codex-skills.js';
import { commandCodeAgentsAdapter } from './command-code-agents.js';
import { commandCodeCommandsAdapter } from './command-code-commands.js';
import { commandCodeMdAdapter } from './command-code-md.js';
import { commandCodeSkillsAdapter } from './command-code-skills.js';
import { continueAgentsAdapter } from './continue-agents.js';
import { continuePromptsAdapter } from './continue-prompts.js';
import { continueRulesAdapter } from './continue-rules.js';
import { continueSkillsAdapter } from './continue-skills.js';
import { copilotAgentsAdapter } from './copilot-agents.js';
import { copilotInstructionsAdapter } from './copilot-instructions.js';
import { copilotPromptsAdapter } from './copilot-prompts.js';
import { copilotSkillsAdapter } from './copilot-skills.js';
import { copilotCliAgentsAdapter } from './copilot-cli-agents.js';
import { copilotCliSkillsAdapter } from './copilot-cli-skills.js';
import { cortexCodeAgentsAdapter } from './cortex-code-agents.js';
import { cortexCodeMdAdapter } from './cortex-code-md.js';
import { cortexCodeSkillsAdapter } from './cortex-code-skills.js';
import { crushCommandsAdapter } from './crush-commands.js';
import { crushMdAdapter } from './crush-md.js';
import { crushSkillsAdapter } from './crush-skills.js';
import { cursorAgentsAdapter } from './cursor-agents.js';
import { cursorCommandsAdapter } from './cursor-commands.js';
import { cursorRulesAdapter } from './cursor-rules.js';
import { cursorSkillsAdapter } from './cursor-skills.js';
import { deepagentsAgentsAdapter } from './deepagents-agents.js';
import { deepagentsMdAdapter } from './deepagents-md.js';
import { deepagentsSkillsAdapter } from './deepagents-skills.js';
import { deepseekMdAdapter } from './deepseek-md.js';
import { deepseekSkillsAdapter } from './deepseek-skills.js';
import { devinAgentsAdapter } from './devin-agents.js';
import { devinMdAdapter } from './devin-md.js';
import { devinSkillsAdapter } from './devin-skills.js';
import { factorydroidAgentsAdapter } from './factorydroid-agents.js';
import { factorydroidCommandsAdapter } from './factorydroid-commands.js';
import { factorydroidMdAdapter } from './factorydroid-md.js';
import { factorydroidSkillsAdapter } from './factorydroid-skills.js';
import { firebenderSkillsAdapter } from './firebender-skills.js';
import { forgecodeMdAdapter } from './forgecode-md.js';
import { forgecodeSkillsAdapter } from './forgecode-skills.js';
import { fxAgentsAdapter } from './fx-agents.js';
import { fxMdAdapter } from './fx-md.js';
import { fxSkillsAdapter } from './fx-skills.js';
import { geminiAgentsAdapter } from './gemini-agents.js';
import { geminiCommandsAdapter } from './gemini-commands.js';
import { geminiMdAdapter } from './gemini-md.js';
import { geminiSkillsAdapter } from './gemini-skills.js';
import { gitlabDuoAgentsAdapter } from './gitlab-duo-agents.js';
import { gitlabDuoCommandsAdapter } from './gitlab-duo-commands.js';
import { gitlabDuoRulesAdapter } from './gitlab-duo-rules.js';
import { gitlabDuoSkillsAdapter } from './gitlab-duo-skills.js';
import { gooseAgentsAdapter } from './goose-agents.js';
import { gooseCommandsAdapter } from './goose-commands.js';
import { gooseRulesAdapter } from './goose-rules.js';
import { gooseSkillsAdapter } from './goose-skills.js';
import { grokBuildAgentsAdapter } from './grok-build-agents.js';
import { grokBuildCommandsAdapter } from './grok-build-commands.js';
import { grokBuildMdAdapter } from './grok-build-md.js';
import { grokBuildRulesAdapter } from './grok-build-rules.js';
import { grokBuildSkillsAdapter } from './grok-build-skills.js';
import { hermesMdAdapter } from './hermes-md.js';
import { hermesSkillsAdapter } from './hermes-skills.js';
import { jcodeSkillsAdapter } from './jcode-skills.js';
import { junieAgentsAdapter } from './junie-agents.js';
import { junieCommandsAdapter } from './junie-commands.js';
import { junieRulesAdapter } from './junie-rules.js';
import { junieSkillsAdapter } from './junie-skills.js';
import { kiloAgentsAdapter } from './kilo-agents.js';
import { kiloCommandsAdapter } from './kilo-commands.js';
import { kiloMdAdapter } from './kilo-md.js';
import { kiloSkillsAdapter } from './kilo-skills.js';
import { kimchiSkillsAdapter } from './kimchi-skills.js';
import { kimiAgentsAdapter } from './kimi-agents.js';
import { kimiMdAdapter } from './kimi-md.js';
import { kimiSkillsAdapter } from './kimi-skills.js';
import { kiroAgentsAdapter } from './kiro-agents.js';
import { kiroPromptsAdapter } from './kiro-prompts.js';
import { kiroRulesAdapter } from './kiro-rules.js';
import { kiroSkillsAdapter } from './kiro-skills.js';
import { kodeMdAdapter } from './kode-md.js';
import { kodeSkillsAdapter } from './kode-skills.js';
import { lettaCodeAgentsAdapter } from './letta-code-agents.js';
import { lettaCodeSkillsAdapter } from './letta-code-skills.js';
import { lingmaSkillsAdapter } from './lingma-skills.js';
import { mcpjamSkillsAdapter } from './mcpjam-skills.js';
import { mimocodeAgentsAdapter } from './mimocode-agents.js';
import { mimocodeCommandsAdapter } from './mimocode-commands.js';
import { mimocodeMdAdapter } from './mimocode-md.js';
import { mimocodeSkillsAdapter } from './mimocode-skills.js';
import { minimaxCodeSkillsAdapter } from './minimax-code-skills.js';
import { mistralVibeAgentsAdapter } from './mistral-vibe-agents.js';
import { mistralVibePromptsAdapter } from './mistral-vibe-prompts.js';
import { mistralVibeSkillsAdapter } from './mistral-vibe-skills.js';
import { musecodeAgentsAdapter } from './musecode-agents.js';
import { musecodeMdAdapter } from './musecode-md.js';
import { musecodeSkillsAdapter } from './musecode-skills.js';
import { muxSkillsAdapter } from './mux-skills.js';
import { neovateSkillsAdapter } from './neovate-skills.js';
import { onaSkillsAdapter } from './ona-skills.js';
import { openbitfunAgentsAdapter } from './openbitfun-agents.js';
import { openbitfunSkillsAdapter } from './openbitfun-skills.js';
import { openclawMdAdapter } from './openclaw-md.js';
import { openclawSkillsAdapter } from './openclaw-skills.js';
import { opencodeAgentsAdapter } from './opencode-agents.js';
import { opencodeCommandsAdapter } from './opencode-commands.js';
import { opencodeMdAdapter } from './opencode-md.js';
import { opencodeRulesAdapter } from './opencode-rules.js';
import { opencodeSkillsAdapter } from './opencode-skills.js';
import { opencodeToolsAdapter } from './opencode-tools.js';
import { openhandsAgentsAdapter } from './openhands-agents.js';
import { openhandsRulesAdapter } from './openhands-rules.js';
import { openhandsSkillsAdapter } from './openhands-skills.js';
import { piMdAdapter } from './pi-md.js';
import { piPromptsAdapter } from './pi-prompts.js';
import { piSkillsAdapter } from './pi-skills.js';
import { pochiSkillsAdapter } from './pochi-skills.js';
import { poolSkillsAdapter } from './pool-skills.js';
import { qoderAgentsAdapter } from './qoder-agents.js';
import { qoderCommandsAdapter } from './qoder-commands.js';
import { qoderMdAdapter } from './qoder-md.js';
import { qoderRulesAdapter } from './qoder-rules.js';
import { qoderSkillsAdapter } from './qoder-skills.js';
import { qoderCnAgentsAdapter } from './qoder-cn-agents.js';
import { qoderCnCommandsAdapter } from './qoder-cn-commands.js';
import { qoderCnMdAdapter } from './qoder-cn-md.js';
import { qoderCnRulesAdapter } from './qoder-cn-rules.js';
import { qoderCnSkillsAdapter } from './qoder-cn-skills.js';
import { qwenAgentsAdapter } from './qwen-agents.js';
import { qwenCommandsAdapter } from './qwen-commands.js';
import { qwenMdAdapter } from './qwen-md.js';
import { qwenRulesAdapter } from './qwen-rules.js';
import { qwenSkillsAdapter } from './qwen-skills.js';
import { qwenWorkflowsAdapter } from './qwen-workflows.js';
import { reasonixCommandsAdapter } from './reasonix-commands.js';
import { reasonixMdAdapter } from './reasonix-md.js';
import { reasonixSkillsAdapter } from './reasonix-skills.js';
import { replitMdAdapter } from './replit-md.js';
import { replitSkillsAdapter } from './replit-skills.js';
import { rooCommandsAdapter } from './roo-commands.js';
import { rooMdAdapter } from './roo-md.js';
import { rooRulesAdapter } from './roo-rules.js';
import { rooSkillsAdapter } from './roo-skills.js';
import { rovodevAgentsAdapter } from './rovodev-agents.js';
import { rovodevCommandsAdapter } from './rovodev-commands.js';
import { rovodevMdAdapter } from './rovodev-md.js';
import { rovodevSkillsAdapter } from './rovodev-skills.js';
import { tabnineAgentsAdapter } from './tabnine-agents.js';
import { tabnineCommandsAdapter } from './tabnine-commands.js';
import { tabnineMdAdapter } from './tabnine-md.js';
import { tabnineSkillsAdapter } from './tabnine-skills.js';
import { taktAgentsAdapter } from './takt-agents.js';
import { taktCommandsAdapter } from './takt-commands.js';
import { taktSkillsAdapter } from './takt-skills.js';
import { theiaAgentsAdapter } from './theia-agents.js';
import { theiaCommandsAdapter } from './theia-commands.js';
import { theiaMdAdapter } from './theia-md.js';
import { theiaSkillsAdapter } from './theia-skills.js';
import { traeAgentsAdapter } from './trae-agents.js';
import { traeCommandsAdapter } from './trae-commands.js';
import { traeMdAdapter } from './trae-md.js';
import { traeRulesAdapter } from './trae-rules.js';
import { traeSkillsAdapter } from './trae-skills.js';
import { traeCnRulesAdapter } from './trae-cn-rules.js';
import { traeCnSkillsAdapter } from './trae-cn-skills.js';
import { warpMdAdapter } from './warp-md.js';
import { warpSkillsAdapter } from './warp-skills.js';
import { windsurfCommandsAdapter } from './windsurf-commands.js';
import { windsurfRulesAdapter } from './windsurf-rules.js';
import { windsurfSkillsAdapter } from './windsurf-skills.js';
import { workbuddySkillsAdapter } from './workbuddy-skills.js';
import { xumAgentsAdapter } from './xum-agents.js';
import { xumMdAdapter } from './xum-md.js';
import { xumSkillsAdapter } from './xum-skills.js';
import { zcodeAgentsAdapter } from './zcode-agents.js';
import { zcodeCommandsAdapter } from './zcode-commands.js';
import { zcodeMdAdapter } from './zcode-md.js';
import { zcodeSkillsAdapter } from './zcode-skills.js';
import { zcodeWorkflowsAdapter } from './zcode-workflows.js';
import { zedMdAdapter } from './zed-md.js';
import { zedSkillsAdapter } from './zed-skills.js';
import { zencoderSkillsAdapter } from './zencoder-skills.js';
import { zenflowSkillsAdapter } from './zenflow-skills.js';
import { zeroAgentsAdapter } from './zero-agents.js';
import { zeroMdAdapter } from './zero-md.js';
import { zeroSkillsAdapter } from './zero-skills.js';
import { zoocodeCommandsAdapter } from './zoocode-commands.js';
import { zoocodeMdAdapter } from './zoocode-md.js';
import { zoocodeRulesAdapter } from './zoocode-rules.js';
import { zoocodeSkillsAdapter } from './zoocode-skills.js';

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
        this.register(adalSkillsAdapter);
        this.register(agentsMdAdapter);
        this.register(aiassistantRulesAdapter);
        this.register(aiassistantSkillsAdapter);
        this.register(aiderMdAdapter);
        this.register(aiderDeskAgentsAdapter);
        this.register(aiderDeskCommandsAdapter);
        this.register(aiderDeskRulesAdapter);
        this.register(aiderDeskSkillsAdapter);
        this.register(ampMdAdapter);
        this.register(ampSkillsAdapter);
        this.register(androidStudioSkillsAdapter);
    this.register(antigravityAgentsAdapter);
        this.register(antigravityRulesAdapter);
        this.register(antigravitySkillsAdapter);
        this.register(antigravityWorkflowsAdapter);
        this.register(augmentAgentsAdapter);
        this.register(augmentCommandsAdapter);
        this.register(augmentRulesAdapter);
        this.register(augmentSkillsAdapter);
        this.register(autohandCodeSkillsAdapter);
        this.register(bbMdAdapter);
        this.register(bbSkillsAdapter);
        this.register(bobCommandsAdapter);
        this.register(bobRulesAdapter);
        this.register(bobSkillsAdapter);
        this.register(claudeAgentsAdapter);
        this.register(claudeCommandsAdapter);
        this.register(claudeMdAdapter);
        this.register(claudeRulesAdapter);
        this.register(claudeSkillsAdapter);
        this.register(claudeWorkflowsAdapter);
        this.register(clineAgentsAdapter);
        this.register(clineCommandsAdapter);
        this.register(clineRulesAdapter);
        this.register(clineSkillsAdapter);
        this.register(codeartsAgentSkillsAdapter);
        this.register(codebuddyAgentsAdapter);
        this.register(codebuddyCommandsAdapter);
        this.register(codebuddyMdAdapter);
        this.register(codebuddyRulesAdapter);
        this.register(codebuddySkillsAdapter);
        this.register(codebuddyWorkflowsAdapter);
        this.register(codebuffMdAdapter);
        this.register(codewhaleAgentsAdapter);
        this.register(codewhaleCommandsAdapter);
        this.register(codewhaleMdAdapter);
        this.register(codewhaleSkillsAdapter);
        this.register(codexAgentsAdapter);
        this.register(codexMdAdapter);
        this.register(codexPromptsAdapter);
        this.register(codexRulesAdapter);
        this.register(codexSkillsAdapter);
        this.register(commandCodeAgentsAdapter);
        this.register(commandCodeCommandsAdapter);
        this.register(commandCodeMdAdapter);
        this.register(commandCodeSkillsAdapter);
        this.register(continueAgentsAdapter);
        this.register(continuePromptsAdapter);
        this.register(continueRulesAdapter);
        this.register(continueSkillsAdapter);
        this.register(copilotAgentsAdapter);
        this.register(copilotInstructionsAdapter);
        this.register(copilotPromptsAdapter);
        this.register(copilotSkillsAdapter);
        this.register(copilotCliAgentsAdapter);
        this.register(copilotCliSkillsAdapter);
        this.register(cortexCodeAgentsAdapter);
        this.register(cortexCodeMdAdapter);
        this.register(cortexCodeSkillsAdapter);
        this.register(crushCommandsAdapter);
        this.register(crushMdAdapter);
        this.register(crushSkillsAdapter);
        this.register(cursorAgentsAdapter);
        this.register(cursorCommandsAdapter);
        this.register(cursorRulesAdapter);
        this.register(cursorSkillsAdapter);
        this.register(deepagentsAgentsAdapter);
        this.register(deepagentsMdAdapter);
        this.register(deepagentsSkillsAdapter);
        this.register(deepseekMdAdapter);
        this.register(deepseekSkillsAdapter);
        this.register(devinAgentsAdapter);
        this.register(devinMdAdapter);
        this.register(devinSkillsAdapter);
        this.register(factorydroidAgentsAdapter);
        this.register(factorydroidCommandsAdapter);
        this.register(factorydroidMdAdapter);
        this.register(factorydroidSkillsAdapter);
        this.register(firebenderSkillsAdapter);
    this.register(forgecodeMdAdapter);
        this.register(forgecodeSkillsAdapter);
        this.register(fxAgentsAdapter);
        this.register(fxMdAdapter);
        this.register(fxSkillsAdapter);
        this.register(geminiAgentsAdapter);
        this.register(geminiCommandsAdapter);
        this.register(geminiMdAdapter);
        this.register(geminiSkillsAdapter);
        this.register(gitlabDuoAgentsAdapter);
        this.register(gitlabDuoCommandsAdapter);
        this.register(gitlabDuoRulesAdapter);
        this.register(gitlabDuoSkillsAdapter);
        this.register(gooseAgentsAdapter);
        this.register(gooseCommandsAdapter);
        this.register(gooseRulesAdapter);
        this.register(gooseSkillsAdapter);
        this.register(grokBuildAgentsAdapter);
        this.register(grokBuildCommandsAdapter);
        this.register(grokBuildMdAdapter);
        this.register(grokBuildRulesAdapter);
        this.register(grokBuildSkillsAdapter);
        this.register(hermesMdAdapter);
        this.register(hermesSkillsAdapter);
        this.register(jcodeSkillsAdapter);
        this.register(junieAgentsAdapter);
        this.register(junieCommandsAdapter);
        this.register(junieRulesAdapter);
        this.register(junieSkillsAdapter);
        this.register(kiloAgentsAdapter);
        this.register(kiloCommandsAdapter);
        this.register(kiloMdAdapter);
        this.register(kiloSkillsAdapter);
        this.register(kimchiSkillsAdapter);
        this.register(kimiAgentsAdapter);
        this.register(kimiMdAdapter);
        this.register(kimiSkillsAdapter);
        this.register(kiroAgentsAdapter);
        this.register(kiroPromptsAdapter);
        this.register(kiroRulesAdapter);
        this.register(kiroSkillsAdapter);
    this.register(kodeMdAdapter);
        this.register(kodeSkillsAdapter);
        this.register(lettaCodeAgentsAdapter);
        this.register(lettaCodeSkillsAdapter);
        this.register(lingmaSkillsAdapter);
        this.register(mcpjamSkillsAdapter);
        this.register(mimocodeAgentsAdapter);
        this.register(mimocodeCommandsAdapter);
        this.register(mimocodeMdAdapter);
        this.register(mimocodeSkillsAdapter);
        this.register(minimaxCodeSkillsAdapter);
        this.register(mistralVibeAgentsAdapter);
        this.register(mistralVibePromptsAdapter);
        this.register(mistralVibeSkillsAdapter);
        this.register(musecodeAgentsAdapter);
        this.register(musecodeMdAdapter);
        this.register(musecodeSkillsAdapter);
        this.register(muxSkillsAdapter);
        this.register(neovateSkillsAdapter);
        this.register(onaSkillsAdapter);
        this.register(openbitfunAgentsAdapter);
        this.register(openbitfunSkillsAdapter);
        this.register(openclawMdAdapter);
        this.register(openclawSkillsAdapter);
        this.register(opencodeAgentsAdapter);
        this.register(opencodeCommandsAdapter);
        this.register(opencodeMdAdapter);
        this.register(opencodeRulesAdapter);
        this.register(opencodeSkillsAdapter);
        this.register(opencodeToolsAdapter);
        this.register(openhandsAgentsAdapter);
        this.register(openhandsRulesAdapter);
        this.register(openhandsSkillsAdapter);
        this.register(piMdAdapter);
        this.register(piPromptsAdapter);
        this.register(piSkillsAdapter);
        this.register(pochiSkillsAdapter);
        this.register(poolSkillsAdapter);
        this.register(qoderAgentsAdapter);
        this.register(qoderCommandsAdapter);
        this.register(qoderMdAdapter);
        this.register(qoderRulesAdapter);
        this.register(qoderSkillsAdapter);
        this.register(qoderCnAgentsAdapter);
        this.register(qoderCnCommandsAdapter);
        this.register(qoderCnMdAdapter);
        this.register(qoderCnRulesAdapter);
        this.register(qoderCnSkillsAdapter);
        this.register(qwenAgentsAdapter);
        this.register(qwenCommandsAdapter);
        this.register(qwenMdAdapter);
        this.register(qwenRulesAdapter);
        this.register(qwenSkillsAdapter);
        this.register(qwenWorkflowsAdapter);
        this.register(reasonixCommandsAdapter);
        this.register(reasonixMdAdapter);
        this.register(reasonixSkillsAdapter);
        this.register(replitMdAdapter);
        this.register(replitSkillsAdapter);
        this.register(rooCommandsAdapter);
        this.register(rooMdAdapter);
        this.register(rooRulesAdapter);
        this.register(rooSkillsAdapter);
        this.register(rovodevAgentsAdapter);
        this.register(rovodevCommandsAdapter);
        this.register(rovodevMdAdapter);
        this.register(rovodevSkillsAdapter);
        this.register(tabnineAgentsAdapter);
        this.register(tabnineCommandsAdapter);
        this.register(tabnineMdAdapter);
        this.register(tabnineSkillsAdapter);
        this.register(taktAgentsAdapter);
        this.register(taktCommandsAdapter);
        this.register(taktSkillsAdapter);
        this.register(theiaAgentsAdapter);
        this.register(theiaCommandsAdapter);
        this.register(theiaMdAdapter);
        this.register(theiaSkillsAdapter);
        this.register(traeAgentsAdapter);
        this.register(traeCommandsAdapter);
        this.register(traeMdAdapter);
        this.register(traeRulesAdapter);
        this.register(traeSkillsAdapter);
    this.register(traeCnRulesAdapter);
        this.register(traeCnSkillsAdapter);
        this.register(warpMdAdapter);
        this.register(warpSkillsAdapter);
        this.register(windsurfCommandsAdapter);
        this.register(windsurfRulesAdapter);
        this.register(windsurfSkillsAdapter);
        this.register(workbuddySkillsAdapter);
        this.register(xumAgentsAdapter);
        this.register(xumMdAdapter);
        this.register(xumSkillsAdapter);
        this.register(zcodeAgentsAdapter);
        this.register(zcodeCommandsAdapter);
        this.register(zcodeMdAdapter);
        this.register(zcodeSkillsAdapter);
        this.register(zcodeWorkflowsAdapter);
        this.register(zedMdAdapter);
        this.register(zedSkillsAdapter);
        this.register(zencoderSkillsAdapter);
        this.register(zenflowSkillsAdapter);
        this.register(zeroAgentsAdapter);
        this.register(zeroMdAdapter);
        this.register(zeroSkillsAdapter);
        this.register(zoocodeCommandsAdapter);
        this.register(zoocodeMdAdapter);
        this.register(zoocodeRulesAdapter);
        this.register(zoocodeSkillsAdapter);
    }

    register(adapter: SyncAdapter): void {
        this.adapters.set(adapter.name, adapter);

        const toolAdapters = (this.toolMap.get(adapter.tool) || []).filter(a => a.name !== adapter.name);
        toolAdapters.push(adapter);
        toolAdapters.sort((a, b) => a.subtype.localeCompare(b.subtype));
        this.toolMap.set(adapter.tool, toolAdapters);
    }

    unregister(name: string): boolean {
        const existing = this.adapters.get(name);
        if (!existing) return false;
        this.adapters.delete(name);
        const toolAdapters = (this.toolMap.get(existing.tool) || []).filter(a => a.name !== name);
        if (toolAdapters.length === 0) {
            this.toolMap.delete(existing.tool);
        } else {
            this.toolMap.set(existing.tool, toolAdapters);
        }
        return true;
    }

    get(tool: string, subtype: string): SyncAdapter | undefined {
        return this.adapters.get(`${tool}-${subtype}`);
    }

    getByName(name: string): SyncAdapter | undefined {
        return this.adapters.get(name);
    }

    getForTool(tool: string): SyncAdapter[] {
        return [...(this.toolMap.get(tool) || [])].sort((a, b) => a.subtype.localeCompare(b.subtype));
    }

    getDefaultForTool(tool: string): SyncAdapter | undefined {
        const toolAdapters = this.getForTool(tool);
        return toolAdapters[0];
    }

    all(): SyncAdapter[] {
        return Array.from(this.adapters.values()).sort(
            (a, b) => a.tool.localeCompare(b.tool) || a.subtype.localeCompare(b.subtype)
        );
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

export {
  SPEC_TOOLS,
  SPEC_ADAPTERS,
  SPEC_ADAPTER_BY_NAME,
  SPEC_TOOL_COUNT,
  SPEC_ADAPTER_COUNT,
  type SpecToolDescriptor,
  type SpecAdapterDescriptor,
  type SpecAdapterMode,
} from '../generated/tools-protocol.generated.js';
