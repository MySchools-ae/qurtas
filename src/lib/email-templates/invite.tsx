import * as React from 'react'

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Text,
  Section,
} from '@react-email/components'

interface InviteEmailProps {
  siteName: string
  siteUrl: string
  confirmationUrl: string
}

export const InviteEmail = ({
  siteName,
  siteUrl,
  confirmationUrl,
}: InviteEmailProps) => (
  <Html lang="ar" dir="rtl">
    <Head />
    <Preview>You've been invited to join {siteName}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={{ color: '#B68A35', fontSize: '26px', fontWeight: 'bold', textAlign: 'center' }}>قرطاس · Qurtas</Text>
        <Section dir="rtl" style={{ backgroundColor: '#fbf1d9', borderRadius: '16px', padding: '24px', textAlign: 'right' }}>
          <Heading style={h1}>دعوة للانضمام إلى قرطاس</Heading>
          <Text style={text}>يسعدنا دعوتك إلى قرطاس. اقبل الدعوة لتعيين كلمة المرور وفتح حساب عضويتك.</Text>
          <Button style={button} href={confirmationUrl}>قبول الدعوة</Button>
        </Section>
        <Section dir="ltr" style={{ paddingTop: '24px', textAlign: 'left' }}>
        <Heading style={h1}>You've been invited</Heading>
        <Text style={text}>
          You've been invited to join{' '}
          <Link href={siteUrl} style={link}>
            <strong>{siteName}</strong>
          </Link>
          . Click the button below to accept the invitation and create your
          account.
        </Text>
        <Button className="dm-btn" style={button} href={confirmationUrl}>
          Accept Invitation
        </Button>
        <Text style={footer}>
          If you weren't expecting this invitation, you can safely ignore this
          email.
        </Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

export default InviteEmail

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '24px', maxWidth: '600px', margin: '0 auto' }
const h1 = {
  fontSize: '22px',
  fontWeight: 'bold' as const,
  color: '#B68A35',
  margin: '0 0 20px',
}
const text = {
  fontSize: '14px',
  color: '#55575d',
  lineHeight: '1.5',
  margin: '0 0 25px',
}
const link = { color: 'inherit', textDecoration: 'underline' }
const button = {
  backgroundColor: '#B68A35',
  color: '#ffffff',
  fontSize: '14px',
  border: '1px solid #B68A35',
  borderRadius: '8px',
  padding: '12px 20px',
  textDecoration: 'none',
}
const footer = { fontSize: '12px', color: '#999999', margin: '30px 0 0' }
