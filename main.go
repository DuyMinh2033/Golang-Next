package main

import (
	"bytes"
	"crypto/sha256"
	"fmt"
	"strconv"
	"time"
)

type Block struct {
	Timestamp int64
	Data      []byte
	Hash      []byte
	PrevHash  []byte
}
type Blockchain struct {
	Blocks []*Block
}

func NewBlock(data string, prevHash []byte) *Block {
	block := &Block{
		Timestamp: time.Now().Unix(),
		Data:      []byte(data),
		PrevHash:  prevHash,
		Hash:      []byte{},
	}
	block.Hash = block.calculateHash()
	return block
}

func (b *Block) calculateHash() []byte {
	info := bytes.Join([][]byte{
		b.PrevHash,
		b.Data,
		[]byte(strconv.FormatInt(b.Timestamp, 10)),
	}, []byte{})
	hash := sha256.Sum256(info)
	return hash[:]
}
func Genesis() *Block {
	return NewBlock("Genesis Block", []byte{})
}

func NewBlockchain() *Blockchain {
	return &Blockchain{[]*Block{Genesis()}}
}

func (bc *Blockchain) AddBlock(data string) {
	prevBlock := bc.Blocks[len(bc.Blocks)-1]
	newBlock := NewBlock(data, prevBlock.Hash)
	bc.Blocks = append(bc.Blocks, newBlock)
}

func main() {
	// bc := NewBlockchain()

	// bc.AddBlock("Send 1 BTC to Alice")
	// bc.AddBlock("Send 2 BTC to Bob")

	// for _, block := range bc.Blocks {
	// 	fmt.Printf("Prev. hash: %x\n", block.PrevHash)
	// 	fmt.Printf("Data: %s\n", block.Data)
	// 	fmt.Printf("Hash: %x\n", block.Hash)
	// 	fmt.Println()
	// }
	bytesTest := []byte("123123")
	fmt.Println("bytesTest", bytesTest)
	fmt.Println("string", string(bytesTest))
}
