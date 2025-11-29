import fs from 'fs';
const FILE = './teams.json';

function read(){
  try {
    const raw = fs.readFileSync(FILE, 'utf8');
    return JSON.parse(raw || '[]');
  } catch (e) {
    return [];
  }
}
function write(data){
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2), 'utf8');
}

export function createTeam({guildId, creatorId, channelId, players, dateTime, teamName}){
  const data = read();
  const id = (data.reduce((m,x)=>Math.max(m,x.id||0),0) || 0) + 1;
  const rec = {
    id,
    guild_id: guildId,
    creator_id: creatorId,
    channel_id: channelId,
    message_id: null,
    players: players || '',
    date_time: dateTime || '',
    team_name: teamName || '',
    created_at: new Date().toISOString()
  };
  data.push(rec);
  write(data);
  return rec;
}

export function getTeam(id){
  const data = read();
  return data.find(x => x.id === id) || null;
}

export function updateTeam(id, fields){
  const data = read();
  const idx = data.findIndex(x=>x.id===id);
  if(idx === -1) return null;
  data[idx] = {...data[idx], ...fields};
  write(data);
  return data[idx];
}

export function setMessageId(id, messageId){
  return updateTeam(id, { message_id: String(messageId) });
}

export function listTeamsByGuild(guildId){
  const data = read();
  return data.filter(x=>x.guild_id===guildId);
}
