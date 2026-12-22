import * as React from 'react'

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Text,
  Section,
} from '@react-email/components'

interface RecoveryEmailProps {
  siteName: string
  confirmationUrl: string
}

export const RecoveryEmail = ({
  siteName,
  confirmationUrl,
}: RecoveryEmailProps) => (
  <Html lang="ar" dir="rtl">
    <Head />
    <Preview>Reset your password for {siteName}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={{ color: '#B68A35', fontSize: '26px', fontWeight: 'bold', textAlign: 'center' }}>قرطاس · Qurtas</Text>
        <Section dir="rtl" style={{ backgroundColor: '#fbf1d9', borderRadius: '16px', padding: '24px', textAlign: 'right' }}>
          <Heading style={h1}>استعادة كلمة المرور</Heading>
          <Text style={text}>تلقينا طلباً لإعادة تعيين كلمة مرور حسابك في قرطاس. اضغط على الزر لاختيار كلمة مرور جديدة. إذا لم تطلب ذلك، تجاهل الرسالة ولن تتغير كلمة مرورك.</Text>
          <Button style={button} href={confirmationUrl}>إعادة تعيين كلمة المرور</Button>
        </Section>
        <Section dir="ltr" style={{ paddingTop: '24px', textAlign: 'left' }}>
        <Heading style={h1}>Reset your password</Heading>
        <Text style={text}>
          We received a request to reset your password for {siteName}. Click
          the button below to choose a new password.
        </Text>
        <Button className="dm-btn" style={button} href={confirmationUrl}>
          Reset Password
        </Button>
        <Text style={footer}>
          If you didn't request a password reset, you can safely ignore this
          email. Your password will not be changed.
        </Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

export default RecoveryEmail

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
