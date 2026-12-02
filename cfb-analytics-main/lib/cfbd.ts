const CFBD_BASE = 'https://api.collegefootballdata.com'

function getKey() {
  const key = process.env.CFBD_API_KEY
  if (!key) throw new Error('CFBD_API_KEY is not set')
  return key
}

// Large responses (advanced stats) sometimes drop mid-body, which undici reports
// as "terminated". Retry those and 5xx responses; a 4xx is a real error.
async function cfbdFetch<T>(path: string, attempts = 3): Promise<T> {
  const url = `${CFBD_BASE}${path}`
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${getKey()}` },
      })
      if (!res.ok) {
        const err = new Error(`CFBD ${path} → ${res.status} ${res.statusText}`)
        if (res.status < 500) throw Object.assign(err, { noRetry: true })
        throw err
      }
      return (await res.json()) as T
    } catch (err: any) {
      if (err?.noRetry || i >= attempts) throw err
      console.warn(`  ↻ CFBD ${path} failed (${err?.message}), retry ${i}/${attempts - 1}`)
      await new Promise((r) => setTimeout(r, 2000 * i))
    }
  }
}

// API returns camelCase
export interface CFBDGame {
  id: number
  season: number
  week: number
  seasonType: string
  startDate: string
  neutralSite: boolean
  conferenceGame: boolean
  attendance: number | null
  homeTeam: string
  homeConference: string
  homePoints: number | null
  // NOTE: camelCase "Postgame", matching the REST response. Not "post", not snake_case —
  // getting this wrong silently writes empty cells, since a bad key is just undefined.
  homePostgameWinProbability: number | null
  awayTeam: string
  awayConference: string
  awayPoints: number | null
  awayPostgameWinProbability: number | null
  completed: boolean
  excitementIndex: number | null
}

export interface CFBDTeam {
  id: number
  school: string
  mascot: string
  abbreviation: string
  conference: string
  color?: string
  altColor?: string
  logos?: string[]
}

export interface CFBDAdvancedStats {
  season: number
  team: string
  conference: string
  offense: {
    plays: number
    drives: number
    ppa: number
    totalPPA: number
    successRate: number
    explosiveness: number
    powerSuccess: number
    stuffRate: number
    lineYards: number
    lineYardsTotal: number
    secondLevelYards: number
    secondLevelYardsTotal: number
    openFieldYards: number
    openFieldYardsTotal: number
    totalOpportunies: number
    pointsPerOpportunity: number
    fieldPosition: { averageStart: number; averagePredictedPoints: number }
    havoc: { total: number; frontSeven: number; db: number }
    standardDowns: { rate: number; ppa: number; successRate: number; explosiveness: number }
    passingDowns: { rate: number; ppa: number; successRate: number; explosiveness: number }
    rushingPlays: { rate: number; ppa: number; totalPPA: number; successRate: number; explosiveness: number }
    passingPlays: { rate: number; ppa: number; totalPPA: number; successRate: number; explosiveness: number }
  }
  defense: {
    plays: number
    drives: number
    ppa: number
    totalPPA: number
    successRate: number
    explosiveness: number
    powerSuccess: number
    stuffRate: number
    lineYards: number
    lineYardsTotal: number
    secondLevelYards: number
    secondLevelYardsTotal: number
    openFieldYards: number
    openFieldYardsTotal: number
    totalOpportunies: number
    pointsPerOpportunity: number
    fieldPosition: { averageStart: number; averagePredictedPoints: number }
    havoc: { total: number; frontSeven: number; db: number }
    standardDowns: { rate: number; ppa: number; successRate: number; explosiveness: number }
    passingDowns: { rate: number; ppa: number; successRate: number; explosiveness: number }
    rushingPlays: { rate: number; ppa: number; totalPPA: number; successRate: number; explosiveness: number }
    passingPlays: { rate: number; ppa: number; totalPPA: number; successRate: number; explosiveness: number }
  }
}

export interface CFBDLines {
  id: number
  homeTeam: string
  awayTeam: string
  week: number
  season: number
  lines: {
    provider: string
    spread: string
    formattedSpread: string
    overUnder: string
    homeMoneyline: number
    awayMoneyline: number
  }[]
}

export async function fetchGames(year: number): Promise<CFBDGame[]> {
  const [regular, postseason] = await Promise.all([
    cfbdFetch<CFBDGame[]>(`/games?year=${year}&seasonType=regular`),
    cfbdFetch<CFBDGame[]>(`/games?year=${year}&seasonType=postseason`).catch(() => [] as CFBDGame[]),
  ])
  return [...regular, ...postseason]
}

export async function fetchTeams(year: number): Promise<CFBDTeam[]> {
  return cfbdFetch<CFBDTeam[]>(`/teams/fbs?year=${year}`)
}

export async function fetchAdvancedStats(year: number): Promise<CFBDAdvancedStats[]> {
  return cfbdFetch<CFBDAdvancedStats[]>(`/stats/season/advanced?year=${year}`)
}

export async function fetchLines(year: number): Promise<CFBDLines[]> {
  return cfbdFetch<CFBDLines[]>(`/lines?year=${year}`)
}

export interface CFBDTeamFull {
  id: number
  school: string
  mascot: string | null
  abbreviation: string | null
  altName1: string | null
  altName2: string | null
  altName3: string | null
  classification: string | null
  conference: string | null
  division: string | null
  color: string | null
  altColor: string | null
  logos: string[] | null
  twitter: string | null
  location: {
    venueId: number | null
    name: string | null
    city: string | null
    state: string | null
    zip: string | null
    countryCode: string | null
    timezone: string | null
    latitude: number | null
    longitude: number | null
    elevation: number | null
    capacity: number | null
    yearConstructed: number | null
    grass: boolean | null
    dome: boolean | null
  } | null
}

export async function fetchTeamsFull(year: number): Promise<CFBDTeamFull[]> {
  return cfbdFetch<CFBDTeamFull[]>(`/teams/fbs?year=${year}`)
}
