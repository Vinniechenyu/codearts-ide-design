/* Model endpoints and routing preferences for the desktop prototype. */
const desktopModels = (() => {
  const modes = [
    {id:'fast', name:'FAST', icon:'event-trigger', desc:'优先响应速度，适合简单任务'},
    {id:'quality', name:'Quality', icon:'spark', desc:'优先深度与准确性，适合复杂分析和高要求任务'}
  ];
  const groups = [
    ['GLM-5','model-zai','适合编程推理、工具调用与多文件修改。','128K',false,[['glm-5-self','内部部署','空闲',0.8],['glm-5-maas','智谱 MaaS','空闲',1.0,'Zhipu']]],
    ['GLM-4.7-Air','model-zai','轻量模型，适合快速补全与批量重构。','128K',false,[['glm-4.7-air-maas','智谱 MaaS','空闲',0.4]]],
    ['Claude Opus 4.5','model-claude','适合复杂架构分析、视觉理解与深度推理。','200K',true,[['claude-opus-4-5','Anthropic MaaS','繁忙',2.5],['claude-opus-4-5-bedrock','Amazon Bedrock','空闲',2.8,'Bedrock']]],
    ['Claude Sonnet 4.5','model-claude','适合代码生成、多文件重构与图文分析。','200K',true,[['claude-sonnet-4-5','Anthropic MaaS','中负载',1.0],['claude-sonnet-4-5-bedrock','Amazon Bedrock','空闲',1.2,'Bedrock']]],
    ['DeepSeek-V3.2','model-deepseek','用于通用代码与文档推理。','128K',false,[['deepseek-v3.2-self','内部部署','空闲',0.6],['deepseek-v3.2-maas','深度求索 MaaS','中负载',0.65,'DeepSeek']]],
    ['DeepSeek-R1','model-deepseek','适合需要多步推理的分析任务。','128K',false,[['deepseek-r1-maas','深度求索 MaaS','未知',0.6]]],
    ['Qwen3-Coder-480B','model-qwen','适合长上下文代码库分析。','256K',false,[['qwen3-coder-self','内部部署','空闲',0.5],['qwen3-coder-bailian','阿里云百炼','空闲',0.35,'Bailian']]]
  ].map(([name,icon,desc,ctx,multimodal,providers])=>({name,icon,desc,ctx,multimodal,
    providers:providers.map(([id,source,load,rate,suffix])=>({id,name,load,consumption:rate.toFixed(2)+"×",variant:suffix?name+'-'+suffix:name,icon,desc,ctx,multimodal,source}))}));
  const endpoints=groups.flatMap(g=>g.providers);
  const levels=['easy','medium','complex','multimodal'];
  const defaults={
    fast:['glm-4.7-air-maas','glm-5-self','claude-sonnet-4-5'],
    quality:['glm-5-self','claude-sonnet-4-5','claude-opus-4-5']
  };
  const key=k=>'codeagent.models.'+k;
  const read=k=>localStorage.getItem(key(k));
  const write=(k,value)=>localStorage.setItem(key(k),value);
  const visible=name=>read('visible.'+name)!=='false';
  const defaultVision=()=>endpoints.find(e=>e.multimodal && e.id===read('vision'))?.id || 'claude-sonnet-4-5';
  function routing(mode) {
    return Object.fromEntries(levels.map((level,i)=>{
      const configured=endpoints.find(e=>e.id===read(mode+'.'+level) && (level!=='multimodal'||e.multimodal));
      return [level,configured?.id || defaults[mode][i] || defaultVision()];
    }));
  }
  function resolve(value) {
    return modes.find(m=>m.id===String(value).toLowerCase()) ||
      endpoints.find(e=>e.id===value || e.name===value) || modes[0];
  }
  function config(value) {
    const selected=resolve(value);
    return selected.source ? {modelId:selected.id,modelProvider:selected.source} :
      {modelId:selected.id,modelRouting:routing(selected.id)};
  }
  return {groups,endpoints,modes,levels,read,write,visible,defaultVision,routing,resolve,config};
})();
