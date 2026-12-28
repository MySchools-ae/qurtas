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

interface SignupEmailProps {
  siteName: string
  siteUrl: string
  recipient: string
  confirmationUrl: string
}

export const SignupEmail = ({
  siteName,
  siteUrl,
  recipient,
  confirmationUrl,
}: SignupEmailProps) => (
  <Html lang="ar" dir="rtl">
    <Head />
    <Preview>Confirm your email for {siteName}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={{ color: '#B68A35', fontSize: '26px', fontWeight: 'bold', textAlign: 'center' }}>قرطاس · Qurtas</Text>
        <Section dir="rtl" style={{ backgroundColor: '#fbf1d9', borderRadius: '16px', padding: '24px', textAlign: 'right' }}>
          <Heading style={h1}>مرحباً بك في عائلتنا</Heading>
          <Text style={text}>شكراً لانضمامك إلى قرطاس. أكّد بريدك الإلكتروني لتفتح صفحة عضويتك. يبقى حسابك قيد الاعتماد حتى تعتمده إدارة قرطاس.</Text>
          <Button style={button} href={confirmationUrl}>تأكيد البريد الإلكتروني</Button>
          <Text style={note}>إذا طلبت إعادة إرسال رابط التأكيد فاستخدم أحدث رسالة فقط؛ الروابط الأقدم تتوقف عن العمل.</Text>
          <Text style={note}>إذا لم يعمل الزر، انسخ الرابط التالي والصقه في المتصفح:</Text>
          <Text dir="ltr" style={rawLink}>
            <Link href={confirmationUrl} style={link}>{confirmationUrl}</Link>
          </Text>
        </Section>
        <Section dir="ltr" style={{ paddingTop: '24px', textAlign: 'left' }}>
        <Heading style={h1}>Confirm your email</Heading>
        <Text style={text}>
          Thanks for signing up for{' '}
          <Link href={siteUrl} style={link}>
            <strong>{siteName}</strong>
          </Link>
          !
        </Text>
        <Text style={text}>
          Please confirm your email address (
          <Link href={`mailto:${recipient}`} style={link}>
            {recipient}
          </Link>
          ) by clicking the button below:
        </Text>
        <Button className="dm-btn" style={button} href={confirmationUrl}>
          Verify Email
        </Button>
        <Text style={note}>
          If you asked for the confirmation link again, use only the latest message; older links stop working.
        </Text>
        <Text style={note}>If the button does not work, copy this link into your browser:</Text>
        <Text style={rawLink}>
          <Link href={confirmationUrl} style={link}>{confirmationUrl}</Link>
        </Text>
        <Text style={footer}>
          If you didn't create an account, you can safely ignore this email.
        </Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

export default SignupEmail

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
const note = { fontSize: '12px', color: '#55575d', lineHeight: '1.6', margin: '20px 0 0' }
const rawLink = {
  fontSize: '11px',
  color: '#55575d',
  lineHeight: '1.5',
  margin: '6px 0 0',
  textAlign: 'left' as const,
  wordBreak: 'break-all' as const,
}
const footer = { fontSize: '12px', color: '#999999', margin: '30px 0 0' }
