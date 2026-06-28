import type { ReactNode } from "react";
import {
  Document,
  Page,
  renderToBuffer,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import type { ResumeContent } from "@/lib/schemas/resume-content";

/** PDF-only palette aligned with context/ui-tokens.md */
const colors = {
  accent: "#7c5cfc",
  sidebar: "#131316",
  sidebarText: "#e7eaf3",
  sidebarMuted: "#99a1af",
  mainText: "#101828",
  bodyText: "#364153",
  muted: "#6a7282",
  chipBg: "#1f2937",
  chipBorder: "#374151",
  divider: "#e7eaf3",
} as const;

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 9.5,
    lineHeight: 1.5,
    color: colors.bodyText,
  },
  accentBar: {
    height: 5,
    backgroundColor: colors.accent,
  },
  header: {
    paddingHorizontal: 32,
    paddingTop: 26,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  name: {
    fontSize: 22,
    fontFamily: "Helvetica-Bold",
    color: colors.mainText,
    letterSpacing: -0.3,
  },
  headline: {
    fontSize: 10.5,
    color: colors.accent,
    marginTop: 4,
    fontFamily: "Helvetica-Bold",
  },
  columns: {
    flexDirection: "row",
    flex: 1,
  },
  sidebar: {
    width: "32%",
    backgroundColor: colors.sidebar,
    paddingHorizontal: 20,
    paddingVertical: 22,
  },
  main: {
    width: "68%",
    paddingHorizontal: 24,
    paddingVertical: 22,
  },
  sidebarSection: {
    marginBottom: 18,
  },
  sidebarTitle: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 1.2,
    color: colors.sidebarMuted,
    marginBottom: 8,
  },
  sidebarLine: {
    fontSize: 8.5,
    color: colors.sidebarText,
    marginBottom: 4,
    lineHeight: 1.45,
  },
  skillWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  skillChip: {
    backgroundColor: colors.chipBg,
    borderWidth: 1,
    borderColor: colors.chipBorder,
    borderRadius: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
    marginBottom: 4,
    marginRight: 4,
  },
  skillChipText: {
    fontSize: 7.5,
    color: colors.sidebarText,
  },
  mainSection: {
    marginBottom: 16,
  },
  mainTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  mainTitleAccent: {
    width: 3,
    height: 14,
    backgroundColor: colors.accent,
    marginRight: 8,
  },
  mainTitle: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    color: colors.mainText,
  },
  summary: {
    fontSize: 9.5,
    color: colors.bodyText,
    lineHeight: 1.55,
  },
  roleBlock: {
    marginBottom: 12,
  },
  roleHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 4,
  },
  roleTitle: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: colors.mainText,
    flex: 1,
    paddingRight: 8,
  },
  roleCompany: {
    fontSize: 9,
    color: colors.accent,
    fontFamily: "Helvetica-Bold",
    marginBottom: 1,
  },
  roleDates: {
    fontSize: 8,
    color: colors.muted,
    textAlign: "right",
    minWidth: 72,
  },
  bulletRow: {
    flexDirection: "row",
    marginBottom: 3,
    paddingRight: 4,
  },
  bulletDot: {
    width: 10,
    fontSize: 9,
    color: colors.accent,
  },
  bulletText: {
    flex: 1,
    fontSize: 9,
    color: colors.bodyText,
    lineHeight: 1.45,
  },
  educationText: {
    fontSize: 8.5,
    color: colors.sidebarText,
    lineHeight: 1.45,
  },
});

function splitContactLine(contactLine: string): string[] {
  return contactLine
    .split(/\s*[·|•,]\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function SidebarSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.sidebarSection}>
      <Text style={styles.sidebarTitle}>{title}</Text>
      {children}
    </View>
  );
}

function MainSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.mainSection}>
      <View style={styles.mainTitleRow}>
        <View style={styles.mainTitleAccent} />
        <Text style={styles.mainTitle}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

type ResumePdfDocumentProps = {
  content: ResumeContent;
};

export function ResumePdfDocument({ content }: ResumePdfDocumentProps) {
  const contactParts = content.contactLine
    ? splitContactLine(content.contactLine)
    : [];

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.accentBar} />

        <View style={styles.header}>
          <Text style={styles.name}>{content.fullName}</Text>
          {content.headline ? (
            <Text style={styles.headline}>{content.headline}</Text>
          ) : null}
        </View>

        <View style={styles.columns}>
          <View style={styles.sidebar}>
            {contactParts.length > 0 ? (
              <SidebarSection title="Contact">
                {contactParts.map((line) => (
                  <Text key={line} style={styles.sidebarLine}>
                    {line}
                  </Text>
                ))}
              </SidebarSection>
            ) : null}

            {content.skills.length > 0 ? (
              <SidebarSection title="Skills">
                <View style={styles.skillWrap}>
                  {content.skills.map((skill) => (
                    <View key={skill} style={styles.skillChip}>
                      <Text style={styles.skillChipText}>{skill}</Text>
                    </View>
                  ))}
                </View>
              </SidebarSection>
            ) : null}

            {content.educationLine ? (
              <SidebarSection title="Education">
                <Text style={styles.educationText}>{content.educationLine}</Text>
              </SidebarSection>
            ) : null}
          </View>

          <View style={styles.main}>
            {content.summary ? (
              <MainSection title="Summary">
                <Text style={styles.summary}>{content.summary}</Text>
              </MainSection>
            ) : null}

            {content.experience.length > 0 ? (
              <MainSection title="Experience">
                {content.experience.map((role) => (
                  <View
                    key={`${role.company}-${role.title}-${role.dateRange}`}
                    style={styles.roleBlock}
                  >
                    {role.company ? (
                      <Text style={styles.roleCompany}>{role.company}</Text>
                    ) : null}
                    <View style={styles.roleHeader}>
                      <Text style={styles.roleTitle}>{role.title}</Text>
                      {role.dateRange ? (
                        <Text style={styles.roleDates}>{role.dateRange}</Text>
                      ) : null}
                    </View>
                    {role.bullets.map((bullet, index) => (
                      <View key={`${role.title}-${index}`} style={styles.bulletRow}>
                        <Text style={styles.bulletDot}>•</Text>
                        <Text style={styles.bulletText}>{bullet}</Text>
                      </View>
                    ))}
                  </View>
                ))}
              </MainSection>
            ) : null}
          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function renderResumePdfBuffer(
  content: ResumeContent,
): Promise<Buffer> {
  const pdf = await renderToBuffer(<ResumePdfDocument content={content} />);
  return Buffer.from(pdf);
}
