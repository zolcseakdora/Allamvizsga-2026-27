import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import type { Sponsor } from '@/src/types/sponsor';
import type { Team } from '@/src/types/team';
import { normalizeTeamName, teamNameKey } from '@/src/utils/team-name';
import { EVENT_CONFIG } from '@/src/constants/event-config';
import type { EventSeason } from '@/src/constants/event-schedule';
import { colors, teamPlaceholderColors } from '@/src/theme/colors';

type TeamsScreenProps = {
  teams: Team[];
  sponsors: Sponsor[];
  eventType: EventSeason;
  currentTeamId?: string;
  onBack: () => void;
  onRefresh: () => void;
  onOpenLink: (link?: string) => void;
  canManageTeam: boolean;
  isHeadOrganizer: boolean;
  onOpenTeamManagement: () => void;
};

function teamCompleteness(team: Team) {
  return [team.logo, team.description, team.videoLink]
    .filter(value => typeof value === 'string' && value.trim().length > 0)
    .length;
}

function getColumnCount(width: number) {
  if (width >= 1200) return 4;
  if (width >= 900) return 3;
  if (width >= 600) return 2;
  return 1;
}

export function TeamsScreen({
  teams,
  sponsors,
  eventType,
  currentTeamId,
  onBack,
  onRefresh,
  onOpenLink,
  canManageTeam,
  isHeadOrganizer,
  onOpenTeamManagement,
}: TeamsScreenProps) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const { features, labels } = EVENT_CONFIG[eventType];
  const columns = getColumnCount(width);
  const uniqueTeams = new Map<string, Team>();
  const sponsorsByTeam = new Map<string, Sponsor[]>();
  sponsors.forEach((sponsor) => {
    const key = teamNameKey(sponsor.team);
    sponsorsByTeam.set(key, [...(sponsorsByTeam.get(key) ?? []), sponsor]);
  });
  let duplicateTeamCount = 0;
  teams.forEach(team => {
    const name = normalizeTeamName(team.name ?? '') || normalizeTeamName(team.id);
    const key = teamNameKey(name);
    const existing = uniqueTeams.get(key);
    if (!existing) {
      uniqueTeams.set(key, team);
    } else {
      duplicateTeamCount += 1;
      if (teamCompleteness(team) > teamCompleteness(existing)) uniqueTeams.set(key, team);
    }
  });
  const visibleTeams = [...uniqueTeams.values()];

  return (
    <SafeAreaView edges={['left', 'right']} style={styles.container}>
      <View style={[styles.webWrapper, width < 900 && styles.mobileWebWrapper]}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={onRefresh}><Text style={styles.refreshText}>🔄 {t('common.refresh')}</Text></TouchableOpacity>
        </View>
        <Text style={[styles.title, width < 900 && styles.mobileTitle]}>🛡️ {t('teams.title')}</Text>
        <Text style={styles.subtitle}>{t('teams.instruction')}</Text>
        {canManageTeam && (
          <TouchableOpacity style={styles.manageButton} onPress={onOpenTeamManagement}>
            <Text style={styles.manageButtonText}>⚙️ {t('teams.manageTeam')}</Text>
          </TouchableOpacity>
        )}
        {isHeadOrganizer && duplicateTeamCount > 0 && (
          <Text style={styles.duplicateWarning}>
            ⚠️ {t('teams.duplicateWarning', { count: duplicateTeamCount })}
          </Text>
        )}

        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          {features.organizerAssignsTeams && currentTeamId ? (
            <Text style={styles.registrationTitle}>
              {t('teams.yourFebrutalisTeam', {
                team: teams.find((team) => team.id === currentTeamId)?.name ?? '',
              })}
            </Text>
          ) : null}
          <View style={styles.grid}>
            {visibleTeams.length === 0 ? (
              <Text style={styles.emptyState}>
                {t(labels.teamsEmpty)}
              </Text>
            ) : (
              visibleTeams.map((team) => {
                const teamSponsors = sponsorsByTeam.get(teamNameKey(team.id)) ?? [];
                const sponsorSplit = Math.ceil(teamSponsors.length / 2);
                const renderSponsorLogos = (items: Sponsor[]) => items.length > 0 && (
                  <View style={styles.sponsorCluster}>
                    {items.map((sponsor) => (
                      <View key={sponsor.id} style={styles.sponsorItem}>
                        <Image
                          source={{ uri: sponsor.logo }}
                          style={styles.sponsorLogo}
                          resizeMode="contain"
                          accessibilityLabel={sponsor.name}
                        />
                      </View>
                    ))}
                  </View>
                );

                return (
                  <View key={team.id} style={[styles.teamItem, { width: `${100 / columns}%` }]}>
                    {renderSponsorLogos(teamSponsors.slice(0, sponsorSplit))}
                    <TouchableOpacity
                      style={[styles.teamLogoCircle, { backgroundColor: team.logo ? 'transparent' : placeholderColor(normalizeTeamName(team.name ?? '') || team.id) }]}
                      onPress={() => onOpenLink(team.videoLink)}
                      accessibilityRole="button"
                      accessibilityLabel={normalizeTeamName(team.name ?? '') || t('teams.unnamed')}
                    >
                      {team.logo
                        ? <Image source={{ uri: team.logo }} style={styles.teamLogoImage} />
                        : <Text style={styles.teamPlaceholder}>{(normalizeTeamName(team.name ?? '') || '?').charAt(0).toUpperCase()}</Text>}
                    </TouchableOpacity>
                    {renderSponsorLogos(teamSponsors.slice(sponsorSplit))}
                    <Text style={styles.teamName} numberOfLines={2}>{normalizeTeamName(team.name ?? '') || t('teams.unnamed')}</Text>
                  </View>
                );
              })
            )}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' },
  webWrapper: { width: '100%', maxWidth: 1200, flex: 1, padding: 24, alignSelf: 'flex-start' },
  mobileWebWrapper: { paddingTop: 12, paddingHorizontal: 12, paddingBottom: 0 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  backText: { color: colors.primary, fontSize: 16, fontWeight: 'bold' },
  refreshText: { color: colors.success, fontSize: 15, fontWeight: 'bold' },
  title: { fontSize: 20, fontWeight: 'bold', color: colors.primary, marginBottom: 6, textAlign: 'center', letterSpacing: 1, marginTop: 15 },
  mobileTitle: { marginTop: 0 },
  subtitle: { fontSize: 13, color: colors.textMuted, marginBottom: 20, textAlign: 'center' },
  manageButton: { backgroundColor: colors.primary, padding: 12, borderRadius: 8, alignItems: 'center' },
  registrationTitle: { color: colors.text, fontWeight: '700', textAlign: 'center', marginBottom: 10 },
  manageButtonText: { color: colors.text, fontWeight: 'bold' },
  duplicateWarning: { color: colors.warning, fontSize: 12, textAlign: 'center', marginTop: 8 },
  list: { flex: 1, width: '100%', marginTop: 10 },
  listContent: { paddingBottom: 32 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'flex-start' },
  emptyState: { textAlign: 'center', width: '100%', color: colors.textSubtle, marginTop: 20 },
  teamItem: { alignItems: 'center', padding: 14, marginBottom: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12 },
  teamLogoCircle: { width: 92, height: 92, borderRadius: 46, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  teamLogoImage: { width: '100%', height: '100%' },
  teamPlaceholder: { color: colors.text, fontSize: 30, fontWeight: 'bold' },
  teamName: { color: colors.text, fontWeight: '700', fontSize: 15, textAlign: 'center', marginTop: 10, marginBottom: 8 },
  sponsorCluster: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 6 },
  sponsorItem: { width: 58, height: 58, borderRadius: 29, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  sponsorLogo: { width: 46, height: 46 },
});

function placeholderColor(name: string) {
  const hash = [...name].reduce((value, character) => value + character.charCodeAt(0), 0);
  return teamPlaceholderColors[hash % teamPlaceholderColors.length];
}