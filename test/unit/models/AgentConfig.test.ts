import { expect } from 'chai';
import {
  AgentType,
  AGENT_CONFIGS,
  getAgentConfig,
  getEnabledAgents,
  agentHasCapability,
  getAgentsWithCapability,
} from '../../../src/models/AgentConfig';

describe('AgentConfig', () => {
  describe('AGENT_CONFIGS', () => {
    it('should have all agent types defined', () => {
      const expectedAgents: AgentType[] = ['claude', 'gpt4', 'copilot', 'codeium', 'custom'];
      for (const agent of expectedAgents) {
        expect(AGENT_CONFIGS[agent]).to.exist;
        expect(AGENT_CONFIGS[agent].id).to.equal(agent);
      }
    });

    it('should have valid agent configurations', () => {
      for (const [id, config] of Object.entries(AGENT_CONFIGS)) {
        expect(config.id).to.equal(id);
        expect(config.name).to.be.a('string').that.is.not.empty;
        expect(config.description).to.be.a('string').that.is.not.empty;
        expect(config.icon).to.be.a('string').that.is.not.empty;
        expect(config.enabled).to.be.a('boolean');
        expect(config.capabilities).to.be.an('object');
      }
    });

    it('should have claude as default with all capabilities', () => {
      const claude = AGENT_CONFIGS.claude;
      expect(claude.capabilities.codeGeneration).to.be.true;
      expect(claude.capabilities.codeAnalysis).to.be.true;
      expect(claude.capabilities.diagramGeneration).to.be.true;
      expect(claude.capabilities.planGeneration).to.be.true;
      expect(claude.capabilities.taskGeneration).to.be.true;
      expect(claude.capabilities.testGeneration).to.be.true;
    });

    it('should have copilot with limited capabilities', () => {
      const copilot = AGENT_CONFIGS.copilot;
      expect(copilot.capabilities.codeGeneration).to.be.true;
      expect(copilot.capabilities.diagramGeneration).to.be.false;
      expect(copilot.capabilities.planGeneration).to.be.false;
    });
  });

  describe('getAgentConfig', () => {
    it('should return the correct agent config', () => {
      const claude = getAgentConfig('claude');
      expect(claude.id).to.equal('claude');
      expect(claude.name).to.equal('Claude');
    });

    it('should return claude as fallback for unknown agent', () => {
      const result = getAgentConfig('unknown' as AgentType);
      expect(result.id).to.equal('claude');
    });
  });

  describe('getEnabledAgents', () => {
    it('should return only enabled agents', () => {
      const enabled = getEnabledAgents();
      expect(enabled).to.be.an('array');
      expect(enabled.length).to.be.greaterThan(0);

      for (const agent of enabled) {
        expect(agent.enabled).to.be.true;
      }
    });

    it('should not include custom agent by default', () => {
      const enabled = getEnabledAgents();
      const customAgent = enabled.find(a => a.id === 'custom');
      expect(customAgent).to.be.undefined;
    });
  });

  describe('agentHasCapability', () => {
    it('should return true for claude with codeGeneration', () => {
      expect(agentHasCapability('claude', 'codeGeneration')).to.be.true;
    });

    it('should return true for claude with diagramGeneration', () => {
      expect(agentHasCapability('claude', 'diagramGeneration')).to.be.true;
    });

    it('should return false for copilot with diagramGeneration', () => {
      expect(agentHasCapability('copilot', 'diagramGeneration')).to.be.false;
    });

    it('should return false for codeium with planGeneration', () => {
      expect(agentHasCapability('codeium', 'planGeneration')).to.be.false;
    });
  });

  describe('getAgentsWithCapability', () => {
    it('should return agents with codeGeneration capability', () => {
      const agents = getAgentsWithCapability('codeGeneration');
      expect(agents).to.be.an('array');
      expect(agents.length).to.be.greaterThan(0);

      for (const agent of agents) {
        expect(agent.capabilities.codeGeneration).to.be.true;
      }
    });

    it('should return fewer agents with diagramGeneration capability', () => {
      const codeGenAgents = getAgentsWithCapability('codeGeneration');
      const diagramAgents = getAgentsWithCapability('diagramGeneration');

      expect(diagramAgents.length).to.be.lessThanOrEqual(codeGenAgents.length);
    });

    it('should return only enabled agents', () => {
      const agents = getAgentsWithCapability('codeGeneration');
      for (const agent of agents) {
        expect(agent.enabled).to.be.true;
      }
    });
  });
});
