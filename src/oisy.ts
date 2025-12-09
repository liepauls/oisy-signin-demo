import { Signer } from '@slide-computer/signer'
import { PostMessageTransport } from '@slide-computer/signer-web'
import { SignerAgent } from '@slide-computer/signer-agent'
import { Agent } from '@dfinity/agent'

let signerInstance: Signer | null = null
let transportInstance: PostMessageTransport | null = null
let agentInstance: SignerAgent | null = null

export const connectToOisy = async (): Promise<{ success: boolean; principal?: string }> => {
  // 1. Create transport
  transportInstance = new PostMessageTransport({
    url: 'https://oisy.com/sign',
    windowOpenerFeatures: 'width=525,height=705',
    establishTimeout: 45000,
    disconnectTimeout: 45000,
    detectNonClickEstablishment: false,
  })

  // 2. Create signer with transport
  signerInstance = new Signer({ transport: transportInstance })
  const established = await transportInstance.establishChannel()
  console.log({ established })

  // 3. Get accounts (this opens popup and does ICRC-25 handshake + ICRC-27 accounts)
  const accounts = await signerInstance.accounts()
  if (!accounts || accounts.length === 0) {
    return { success: false }
  }

  const principal = accounts[0].owner
  const principalString = principal.toString()

  // 4. Create SignerAgent for canister calls
  agentInstance = await SignerAgent.create({
    signer: signerInstance,
    account: principal,
  })

  return { success: true, principal: principalString }
}

export const disconnectFromOisy = async (): Promise<void> => {
  await signerInstance?.closeChannel()
  signerInstance = null
  transportInstance = null
  agentInstance = null
}

export const getOisyAgent = (): Agent | null => agentInstance
export const getOisySigner = (): Signer | null => signerInstance
