import * as React from 'react'

import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Text,
  Section,
} from '@react-email/components'

interface ReauthenticationEmailProps {
  token: string
}

export const ReauthenticationEmail = ({ token }: ReauthenticationEmailProps) => (
  <Html lang="ar" dir="rtl">
    <Head />
    <Preview>Your verification code</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={{ color: '#B68A35', fontSize: '26px', fontWeight: 'bold', textAlign: 'center' }}>قرطاس · Qurtas</Text>
        <Section dir="rtl" style={{ backgroundColor: '#fbf1d9', borderRadius: '16px', padding: '24px', textAlign: 'right' }}>
          <Heading style={h1}>تأكيد هويتك</Heading>
          <Text style={text}>استخدم رمز التحقق أدناه لتأكيد هويتك. إذا لم تطلبه، تجاهل الرسالة.</Text>
          <Text dir="ltr" style={codeStyle}>{token}</Text>
        </Section>
        <Section dir="ltr" style={{ paddingTop: '24px', textAlign: 'left' }}>
        <Heading style={h1}>Confirm reauthentication</Heading>
        <Text style={text}>Use the code below to confirm your identity:</Text>
        <Text style={codeStyle}>{token}</Text>
        <Text style={footer}>
          This code will expire shortly. If you didn't request this, you can
          safely ignore this email.
        </Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

export default ReauthenticationEmail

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
const codeStyle = {
  fontFamily: 'Courier, monospace',
  fontSize: '22px',
  fontWeight: 'bold' as const,
  color: '#B68A35',
  margin: '0 0 30px',
}
const footer = { fontSize: '12px', color: '#999999', margin: '30px 0 0' }
