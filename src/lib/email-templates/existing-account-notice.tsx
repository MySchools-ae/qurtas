import * as React from 'react'
import { Body, Button, Container, Head, Heading, Html, Preview, Section, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  signInUrl?: string
}

const FALLBACK_URL = 'https://qurtas.lovable.app/auth'

/** Tells the owner of a confirmed account that someone tried to register with their address. */
const ExistingAccountNotice = ({ signInUrl }: Props) => {
  const url = signInUrl ?? FALLBACK_URL
  return (
    <Html lang="ar" dir="rtl">
      <Head />
      <Preview>محاولة تسجيل ببريدك في قرطاس · Sign-up attempt with your Qurtas email</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={brand}>قرطاس · Qurtas</Text>
          <Section dir="rtl" style={arabic}>
            <Heading style={h1}>تنبيه أمني</Heading>
            <Text style={text}>
              حاول شخص ما التسجيل بكتابة البريد الإلكتروني المسجل في قرطاس، ننصحك بالدخول على الموقع وإعادة تعيين رمز المرور. تجاهل الرسالة إن لم تكن أنت المعني بها.
            </Text>
            <Button style={button} href={url}>الدخول إلى قرطاس</Button>
            <Text style={note}>لم يُنشأ حساب جديد، ولم يتغير أي شيء في عضويتك.</Text>
          </Section>
          <Section dir="ltr" style={english}>
            <Heading style={h1}>Security notice</Heading>
            <Text style={text}>
              Someone tried to sign up using the email address registered with Qurtas. We recommend that you sign in to the site and reset your password. Ignore this message if it does not concern you.
            </Text>
            <Button style={button} href={url}>Sign in to Qurtas</Button>
            <Text style={note}>No new account was created, and nothing in your membership has changed.</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: ExistingAccountNotice,
  subject: 'تنبيه أمني: محاولة تسجيل ببريدك في قرطاس | Security notice from Qurtas',
  displayName: 'Sign-up attempt on an existing account',
  previewData: { signInUrl: FALLBACK_URL },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '24px', maxWidth: '600px', margin: '0 auto' }
const brand = { color: '#B68A35', fontSize: '26px', fontWeight: 'bold' as const, textAlign: 'center' as const }
const arabic = { backgroundColor: '#fbf1d9', borderRadius: '16px', padding: '24px', textAlign: 'right' as const }
const english = { paddingTop: '24px', textAlign: 'left' as const }
const h1 = { fontSize: '22px', fontWeight: 'bold' as const, color: '#B68A35', margin: '0 0 20px' }
const text = { fontSize: '14px', color: '#55575d', lineHeight: '1.7', margin: '0 0 25px' }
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
