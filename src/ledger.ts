import { Actor, Agent } from '@icp-sdk/core/agent'
import { Principal } from '@icp-sdk/core/principal'
import { IDL } from '@icp-sdk/core/candid'

// ICP Ledger canister ID
const ICP_LEDGER_CANISTER_ID = 'ryjl3-tyaaa-aaaaa-aaaba-cai'

// Minimal IDL for ICP ledger transfer (ICRC-1)
const icrc1TransferArgs = IDL.Record({
  to: IDL.Record({
    owner: IDL.Principal,
    subaccount: IDL.Opt(IDL.Vec(IDL.Nat8)),
  }),
  fee: IDL.Opt(IDL.Nat),
  memo: IDL.Opt(IDL.Vec(IDL.Nat8)),
  from_subaccount: IDL.Opt(IDL.Vec(IDL.Nat8)),
  created_at_time: IDL.Opt(IDL.Nat64),
  amount: IDL.Nat,
})

const icrc1TransferResult = IDL.Variant({
  Ok: IDL.Nat,
  Err: IDL.Variant({
    BadFee: IDL.Record({ expected_fee: IDL.Nat }),
    BadBurn: IDL.Record({ min_burn_amount: IDL.Nat }),
    InsufficientFunds: IDL.Record({ balance: IDL.Nat }),
    TooOld: IDL.Null,
    CreatedInFuture: IDL.Record({ ledger_time: IDL.Nat64 }),
    Duplicate: IDL.Record({ duplicate_of: IDL.Nat }),
    TemporarilyUnavailable: IDL.Null,
    GenericError: IDL.Record({ error_code: IDL.Nat, message: IDL.Text }),
  }),
})

const idlFactory = () => {
  return IDL.Service({
    icrc1_transfer: IDL.Func([icrc1TransferArgs], [icrc1TransferResult], []),
  })
}

export interface TransferResult {
  success: boolean
  blockIndex?: bigint
  error?: string
}

export const transferICP = async (
  agent: Agent,
  to: string,
  amountE8s: bigint
): Promise<TransferResult> => {
  try {
    const toPrincipal = Principal.fromText(to)

    const actor = Actor.createActor(idlFactory, {
      agent,
      canisterId: ICP_LEDGER_CANISTER_ID,
    })

    const result = await actor.icrc1_transfer({
      to: {
        owner: toPrincipal,
        subaccount: [],
      },
      fee: [],
      memo: [],
      from_subaccount: [],
      created_at_time: [],
      amount: amountE8s,
    })

    if ('Ok' in (result as { Ok?: bigint })) {
      return {
        success: true,
        blockIndex: (result as { Ok: bigint }).Ok,
      }
    } else {
      const err = (result as { Err: Record<string, unknown> }).Err
      const errorKey = Object.keys(err)[0]
      return {
        success: false,
        error: `Transfer failed: ${errorKey}`,
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}
